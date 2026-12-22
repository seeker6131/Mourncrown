extends Node
## The mine (opens with the open beta), offline: past the checkpoint on the left; an arrow at each tunnel mouth, walking
## up into one (or its button) goes into the cave, the cave's left end comes back out at the tunnel; six rocks on the
## cave floor; no pickaxe, no swing; a swing a second at most, with the pickaxe pose; a rock takes its kind's swings,
## then its ore is in the bag and a new rock stands there; every swing costs fullness and wears the pickaxe (it breaks
## after PICK_HITS); too hungry or a full storage stops the digging, the status line says why; shop clothes swing too, a
## piece without swing frames leans instead; a tap on a rock from afar walks there and swings; the shop sells pickaxes and buys the ore
## back. Portrait and landscape; shots of each.
var main
var h
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func shot(n: String) -> void:
	await wait(0.3)
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/mine_%s.png" % [d, n])
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func _stand(p: Vector2) -> void:
	h.close_panels()
	main.target = null
	main.player.position = p
	await wait(0.3)
## hold a direction on the keyboard until the zone changes (or time runs out)
func _hold(action: String, secs: float) -> void:
	var from: String = main.zone
	Input.action_press(action)
	var t := 0.0
	while t < secs and main.zone == from:
		await wait(0.05)
		t += 0.05
	Input.action_release(action)
	await wait(0.8)
func _door_arrows() -> Array:
	return main.front.get_children().filter(func(n): return n.has_meta("exit_arrow") and n.get_meta("to") == "mine_cave" and not n.is_queued_for_deletion())
func _status() -> String:
	return h.farm_info.text if h.farm_bar.visible else ""
## the rock textures on the cave floor are the rocks in Game.mine
func _floor_matches() -> bool:
	var rocks := Game.mine_rocks()
	for i in rocks.size():
		var r: Sprite2D = main._cave_rocks[i]
		if not r.visible or r.texture == null or not str(rocks[i][0]) in r.texture.resource_path:
			return false
	return main._cave_rocks.size() == Game.MINE_SLOTS

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 2000
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	get_window().size = Vector2i(1280, 720)
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.8)
	h = main.hud
	# the open beta: 1 Jan 2027, 10:00 Thai time
	Net._clock_off = float(Game.OPENS.mine) + 10 * 3600 - Time.get_unix_time_from_system()
	ok(Game.zone_open("mine") and Game.zone_open("mine_cave") and main.route()[0] == "mine" and not "mine_cave" in main.route(),
		"the open beta: the mine is the left end of the city, the cave is not on the road")
	ok(not "mine_cave" in h.zone_order(), "the cave is not on the taxi map (only the tunnels lead in)")
	main.travel("immigration")
	await wait(1.0)
	ok(main.neighbour("immigration", -1) == "mine", "left of the checkpoint: the mine")
	main.travel("mine")
	await wait(1.0)
	ok(main.zone == "mine", "the taxi / walking gets there")
	var signs := {}
	for s in main._signs:
		if is_instance_valid(s):
			signs[s.get_meta("spot")[1]] = int(signs.get(s.get_meta("spot")[1], 0)) + 1
	ok(signs.get("mine_dig", 0) == 2 and signs.get("mine_shop", 0) == 1, "two tunnels and the tools shop have their signs: %s" % signs)
	var arrows: Array = _door_arrows()
	var texts: Array = arrows.map(func(a): return a.find_children("*", "Label", true, false).map(func(l): return l.text))
	ok(arrows.size() == 2 and texts.all(func(t): return "ถ้ำเหมือง" in t), "an arrow at each tunnel mouth says ถ้ำเหมือง: %s" % [texts])
	ok(arrows.all(func(a): return absf(a.position.x - main.CAVE_DOORS[arrows.find(a)]) < 1.0 and a.position.y < main.WALK_MIN_Y),
		"the arrows stand over the rails, behind the street")
	await shot("zone")
	# at the tunnel: the button; walking up into the mouth goes in
	await _stand(Vector2(main.CAVE_DOORS[0], main.WALK_MIN_Y + 30))
	ok(not main.spot.is_empty() and main.spot[1] == "mine_dig" and h.spot_btn.visible and "ถ้ำ" in h.spot_btn.text, "at the tunnel: the button (%s)" % h.spot_btn.text)
	await _hold("ui_up", 3.0)
	ok(main.zone == "mine_cave", "walking up into the tunnel mouth: into the cave")
	ok(main.player.position.x < 80.0, "in at the cave's left end, where the tunnel comes in (x %d)" % main.player.position.x)
	ok(DayNight.zone("mine_cave").is_empty(), "the cave has no night: lit by its lanterns")
	ok(_floor_matches(), "six rocks on the floor, as Game.mine has them: %s" % [Game.mine_rocks()])
	ok(h.farm_bar.visible and not h._farm_grid.visible and "อีเต้อ 0" in _status(), "the status line instead of the farm tools: %s" % _status().replace("\n", " / "))
	var outs: Array = main.front.get_children().filter(func(n): return n.has_meta("exit_arrow") and n.get_meta("to") == "mine" and not n.is_queued_for_deletion())
	ok(outs.size() == 1 and outs[0].position.x < 100.0, "one arrow at the left end, the way back to the mine")
	await shot("cave")
	# no pickaxe: walk up to a rock, no swing
	var rocks0 := Game.mine_rocks().duplicate(true)
	await _stand(main.rock_stand(0))
	ok(main.spot.size() > 4 and main.spot[1] == "cave_rock" and main.spot[4] == 0 and h.spot_btn.visible, "at rock 0: its button (%s)" % h.spot_btn.text)
	ok(h.ROCK_NAMES[str(rocks0[0][0])] in h.spot_btn.text, "the button names the rock")
	h.use_spot()
	await wait(0.3)
	ok(Game.mine_rocks()[0][1] == rocks0[0][1] and "อีเต้อ" in _status(), "no pickaxe: no swing, the line says why")
	ok(main.player.action != "mine", "no swing pose either")
	await shot("no_pickaxe")
	# out at the left end: back at the tunnel; standing there does not send you straight back in
	await _stand(Vector2(60, 262))
	await _hold("ui_left", 3.0)
	ok(main.zone == "mine", "the cave's left end: back to the mine")
	ok(absf(main.player.position.x - main.CAVE_DOORS[0]) < 20.0 and main.player.position.y > main.WALK_MIN_Y, "out at the mouth of the tunnel (x %d, the key still held a moment)" % main.player.position.x)
	await wait(0.5)
	ok(main.zone == "mine", "and staying out (no bounce back in)")
	# the shop
	await _stand(Vector2(470, 262))
	ok(not main.spot.is_empty() and main.spot[1] == "mine_shop", "at the tools shop")
	h.use_spot()
	await wait(0.4)
	ok(h.sheet.visible and h._sheet_title.text == "ร้านอุปกรณ์เหมือง", "the shop opens")
	Game.buy_item("pickaxe", 1)
	ok(Game.count("pickaxe") == 1 and Game.coins == 2000 - Game.ITEMS.pickaxe.buy, "a pickaxe for %d coins" % Game.ITEMS.pickaxe.buy)
	await shot("shop")
	# the other tunnel's button
	await _stand(Vector2(main.CAVE_DOORS[1], 262))
	ok(not main.spot.is_empty() and main.spot[1] == "mine_dig", "at the second tunnel")
	h.use_spot()
	await wait(1.2)
	ok(main.zone == "mine_cave", "its button goes in too")
	# digging, with the pose
	Game.hunger = 100.0
	ok(main.player.has_pose("mine", "west"), "the starter outfit has the swing frames")
	await _stand(main.rock_stand(1))
	var kind := str(Game.mine_rocks()[1][0])
	var need := int(Game.mine_rocks()[1][1])
	h.use_spot()
	await wait(0.1)
	var face := "east" if main.CAVE_ROCKS[1].x > main.player.position.x else "west"
	ok(main.player.action == "mine" and main.player.dir == face, "a swing: the pickaxe pose, facing the rock (%s %s)" % [main.player.action, main.player.dir])
	await shot("swing")
	await wait(1.0)
	ok(main.player.action == "", "the pose ends after the swing")
	var hp1 := int(Game.mine_rocks()[1][1])
	ok(hp1 == need - 1 or (need == 1 and str(Game.mine_rocks()[1][0]) != kind), "one swing counted (%d -> %d)" % [need, hp1])
	await wait(4.0)
	kind = str(Game.mine_rocks()[1][0])
	need = int(Game.mine_rocks()[1][1])
	for k in 4:
		main.cave_swing(1)
	await wait(0.1)
	var done := need - int(Game.mine_rocks()[1][1]) if str(Game.mine_rocks()[1][0]) == kind and int(Game.mine_rocks()[1][1]) > 0 else -1
	ok(done >= 1 and done <= Game.MINE_TOKENS - 1 or need <= Game.MINE_TOKENS - 1, "four taps at once: at most %d swings count (%d of a %d-swing rock)" % [Game.MINE_TOKENS - 1, done, need])
	# break rock 2 (from its left side: facing right) and count its ore
	await wait(3.5)
	main.player.position = Vector2(main.CAVE_ROCKS[2].x - 50, main.CAVE_ROCKS[2].y)
	await _stand(main.rock_stand(2))
	kind = str(Game.mine_rocks()[2][0])
	need = int(Game.mine_rocks()[2][1])
	var ore := "ore_" + kind
	var had := Game.count(ore)
	var wear0 := int(Game.mine.get("wear", 0))
	var hunger0 := Game.hunger
	for k in need:
		main.cave_swing(2)
		if k == 0:
			await wait(0.1)
			ok(main.player.dir == "east", "standing left of the rock: facing right to swing")
			await wait(0.95)
		else:
			await wait(1.05)
	ok(Game.count(ore) == had + 1, "a %s rock: %d swings, one %s in the bag" % [kind, need, Game.item_name(ore)])
	ok(int(Game.mine_rocks()[2][1]) > 0, "a new rock stands in its place (%s)" % Game.mine_rocks()[2][0])
	ok(_floor_matches(), "the floor shows the new rock")
	var used := hunger0 - Game.hunger      # the swings' cost, plus the ordinary hunger of those seconds
	ok(used >= need * Game.MINE_HUNGER - 0.01 and used < need * Game.MINE_HUNGER + 0.8 and int(Game.mine.get("wear", 0)) == wear0 + need,
		"fullness %.2f -> %.2f, pickaxe wear %d -> %d" % [hunger0, Game.hunger, wear0, int(Game.mine.get("wear", 0))])
	ok("สึก" in _status(), "the line shows the wear: %s" % _status().replace("\n", " / "))
	await shot("dug")
	# the pickaxe breaks
	Game.mine["wear"] = Game.PICK_HITS - 1
	await wait(1.1)
	main.cave_swing(3)
	await wait(0.2)
	ok(Game.count("pickaxe") == 0 and int(Game.mine.wear) == 0, "after %d swings the pickaxe breaks" % Game.PICK_HITS)
	# hungry, full
	Game.add_item("pickaxe", 1)
	Game.hunger = Game.MINE_MIN_HUNGER - 0.5
	await wait(1.1)
	var hp := int(Game.mine_rocks()[4][1])
	main.cave_swing(4)
	await wait(0.2)
	ok(int(Game.mine_rocks()[4][1]) == hp and "หิว" in _status(), "too hungry: no swing, the line says so")
	Game.hunger = 100.0
	Game.storage["crop_corn"] = Game.STORAGE_MAX - Game.storage_total()
	await wait(1.1)
	main.cave_swing(4)
	await wait(0.2)
	ok(int(Game.mine_rocks()[4][1]) == hp and "โกดังเต็ม" in _status(), "a full storage: no swing, the line says so")
	Game.storage.erase("crop_corn")
	# a shop outfit swings too (every piece has the swing frames since 22 Dec)
	var o0: Dictionary = main.player.outfit.duplicate()
	main.player.outfit["top"] = "top_biker_black"
	main.player.outfit["bottom"] = "bottom_suit_black"
	main.player.refresh()
	ok(main.player.has_pose("mine", "west"), "a shop jacket and trousers have the swing frames")
	await wait(1.1)
	hp = int(Game.mine_rocks()[4][1])
	await _stand(main.rock_stand(4))
	main.cave_swing(4)
	await wait(0.1)
	ok(main.player.action == "mine" and (int(Game.mine_rocks()[4][1]) == hp - 1 or str(Game.mine_rocks()[4][0]) != "" and hp == 1), "it digs with the swing")
	# a piece that has no swing frames (a new one some day): the swing counts, the body leans, no pose
	main.player.outfit["top"] = "top_not_drawn_yet"
	main.player.refresh()
	ok(not main.player.has_pose("mine", "west"), "a piece without swing frames")
	await wait(1.1)
	hp = int(Game.mine_rocks()[4][1])
	await _stand(main.rock_stand(4))
	main.cave_swing(4)
	await wait(0.1)
	ok(main.player.action == "" and (int(Game.mine_rocks()[4][1]) == hp - 1 or str(Game.mine_rocks()[4][0]) != "" and hp == 1), "it still digs, standing whole (no half-dressed pose)")
	main.player.outfit = o0
	main.player.refresh()
	# a tap on a rock from afar: walk over, swing
	await wait(1.1)
	await _stand(Vector2(main.CAVE_ROCKS[5].x + 80, main.CAVE_ROCKS[5].y - 20))
	var hp5 := int(Game.mine_rocks()[5][1])
	var k5 := str(Game.mine_rocks()[5][0])
	var sp: Vector2 = main.get_canvas_transform() * (main.CAVE_ROCKS[5] + Vector2(0, -18))
	ok(main.tap_at(sp), "a tap on rock 5 is taken")
	for i in 60:
		if main._pending_rock < 0:
			break
		await wait(0.05)
	await wait(0.1)
	ok(main.player.position.distance_to(main.rock_stand(5)) < 3.0, "walked over to its side")
	ok(int(Game.mine_rocks()[5][1]) == hp5 - 1 or str(Game.mine_rocks()[5][0]) != k5, "and swung at it on arrival")
	# portrait
	get_window().size = Vector2i(720, 1280)
	await wait(0.8)
	await _stand(main.rock_stand(3))
	var br := _rect(h.spot_btn)
	ok(h.spot_btn.visible and br.size.y >= 32 and get_viewport().get_visible_rect().encloses(br), "portrait: the rock's button on screen, big enough")
	var lr := _rect(h.farm_info)
	ok(get_viewport().get_visible_rect().encloses(lr), "portrait: the status line on screen")
	await shot("cave_portrait")
	get_window().size = Vector2i(1280, 720)
	await wait(0.6)
	# selling the ore back
	main.travel("mine")
	await wait(1.2)
	Game.add_item("ore_gold", 3)
	await _stand(Vector2(470, 262))
	h.use_spot()
	await wait(0.4)
	var c0 := Game.coins
	var n := Game.count("ore_gold")
	Game.sell_item("ore_gold", n)
	ok(Game.coins == c0 + n * Game.ITEMS.ore_gold.sell and Game.count("ore_gold") == 0, "the shop buys ore back at its price")
	h.close_panels()
	# before the open beta: no mine anywhere
	Net._clock_off = float(Game.OPENS.mine) - 3600 - Time.get_unix_time_from_system()
	ok(not Game.zone_open("mine") and not Game.zone_open("mine_cave") and main.route()[0] == "immigration" and main.travel_block("mine_cave") != "",
		"before 1 Jan 2027: the mine and its cave are not there, going in is refused")
	Net._clock_off = 0.0
	print("MINECHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
