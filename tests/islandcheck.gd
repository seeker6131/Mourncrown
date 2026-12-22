extends Node
## The port and the island (open with the open beta), offline: the port is on the road between the fishing pier and
## downtown and on the taxi map, the island on neither (no road off it, no arrows); swimwear is sold only in the port's
## swim shop (not in the clothes shop); the ferry refuses anyone without a swim top and a swim bottom on, and takes the
## fare once; on the island everyone is barefoot, its people in swimwear, the wardrobe offers only swimwear, the taxi
## and the road do not leave; changing sex there puts on the swimwear of that sex the player has (none: no change);
## the beach bar's drinks (paid, fuller, the sip), the loungers (free, reclined on one, up on walking, as long as you
## like, the nearest free one of two), the surfboard (rented: out on the waves, back after, back on it free in its time),
## the sea fish off the pier; the ferry back is free; a reload on the island
## opens there; the cage takes you off it. Both sexes have every island pose. Landscape and portrait shots.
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
	get_viewport().get_texture().get_image().save_png("%s/island_%s.png" % [d, n])
func _stand(p: Vector2) -> void:
	h.close_panels()
	main.target = null
	main.player.position = p
	await wait(0.4)
func _signs() -> Dictionary:
	var out := {}
	for s in main._signs:
		if is_instance_valid(s):
			out[s.get_meta("spot")[1]] = int(out.get(s.get_meta("spot")[1], 0)) + 1
	return out
func _arrows() -> int:
	return main.front.get_children().filter(func(n): return n.has_meta("exit_arrow") and not n.is_queued_for_deletion()).size()
## 23:00 for a moment: the zone's night picture and lamps, a shot, then the time as it was
func _night_shot(z: String) -> void:
	var m0: float = Game.minutes
	Game.minutes = floorf(Game.minutes / 1440.0) * 1440.0 + 23 * 60.0
	await wait(0.5)
	ok(main._night_sprite != null and main._night_sprite.visible and main._night_sprite.modulate.a > 0.99, "%s at night: its night picture" % z)
	await shot(z + "_night")
	Game.minutes = m0
	await wait(0.4)
func _swim_on(sex: String) -> Dictionary:
	var o: Dictionary = Catalog.default_outfit(sex)
	o["top"] = Game.SWIM_SHOP[sex][0]
	o["bottom"] = Game.SWIM_SHOP[sex][2]
	return o

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 5000; Game.hunger = 40.0
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	get_window().size = Vector2i(1280, 720)
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)

func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.8)
	h = main.hud
	var opens: int = Game.OPENS.island
	# ---- the closed beta: no port, no island
	Net._clock_off = float(opens) - 86400.0 - Time.get_unix_time_from_system()
	ok(not Game.zone_open("port") and not Game.zone_open("island") and not "port" in main.route() and not "port" in h.zone_order(),
		"the closed beta: the port is not on the road or the taxi map")
	ok(main.travel_block("port") == "ยังไม่เปิด", "the closed beta: nobody gets to the port")
	# ---- the open beta
	Net._clock_off = float(opens) + 10 * 3600 - Time.get_unix_time_from_system()
	var r: Array = main.route()
	ok(r.find("port") == r.find("fishing") + 1 and r.find("downtown") == r.find("port") + 1 and not "island" in r,
		"the open beta: the port lies between the fishing pier and downtown, the island is off the road: %s" % [r])
	ok("port" in h.zone_order() and not "island" in h.zone_order(), "the port is on the taxi map, the island is not")
	ok(main.neighbour("island", -1) == "" and main.neighbour("island", 1) == "", "the island has no road on either side")
	ok(main.travel_block("island") != "", "no taxi or road to the island: the ferry only")
	main.travel("port")
	await wait(1.0)
	ok(main.zone == "port" and _signs().get("swim_shop", 0) == 1 and _signs().get("ferry", 0) == 1,
		"the port: the swim shop and the ferry have their signs: %s" % _signs())
	ok(not main.player.barefoot, "shoes on at the port")
	await shot("port")
	await _night_shot("port")
	# ---- the ferry refuses without swimwear
	await _stand(Vector2(282, 260))
	ok(main.spot.size() > 1 and main.spot[1] == "ferry", "at the ticket window: its button")
	h.use_spot()
	await wait(0.4)
	ok(h.sheet.visible, "the ferry's window opens")
	await shot("ferry_refused")
	var c0: int = Game.coins
	ok(not await Game.ferry("island") and not Game.on_island and Game.coins == c0, "no swimwear on: the ferry refuses, nothing paid")
	# ---- swimwear only in the swim shop
	h.close_panels()
	h.open_boutique("shop")
	var in_shop := false
	for t in h._bq_tab_list():
		h._bq_tab = t[0]
		for id in h._bq_items():
			if id in Game.SWIM_SHOP.male or id in Game.SWIM_SHOP.female:
				in_shop = true
	ok(not in_shop, "the clothes shop does not sell swimwear")
	h.close_panels()
	await _stand(Vector2(440, 260))
	ok(main.spot.size() > 1 and main.spot[1] == "swim_shop", "at the swim shop: its button")
	h.use_spot()
	await wait(0.5)
	var listed: Array = h._bq_items()
	listed.sort()
	var sold: Array = Game.SWIM_SHOP[main.player.sex].duplicate()
	sold.sort()
	ok(h.boutique.visible and h._bq_mode == "swim" and listed == sold,
		"the swim shop sells its swimwear for this sex: %s" % [h._bq_items()])
	await shot("swim_shop")
	h.close_panels()
	var sex: String = main.player.sex
	for id in [Game.SWIM_SHOP[sex][0], Game.SWIM_SHOP[sex][2]]:
		ok(Game.buy_clothes(id) and Game.owns(id), "bought %s" % id)
	# half a swimsuit: still refused
	main.player.outfit["bottom"] = Game.SWIM_SHOP[sex][2]
	main.player.refresh()
	main.save_player()
	c0 = Game.coins
	ok(not await Game.ferry("island") and not Game.on_island and Game.coins == c0, "only the swim bottom on: still refused")
	main.player.outfit["top"] = Game.SWIM_SHOP[sex][0]
	main.player.refresh()
	main.save_player()
	# in swimwear at the port, the sex button gives the other sex's swimwear too when it is owned (else its usual clothes)
	var oth: String = "female" if sex == "male" else "male"
	h._cycle("sex", 1)
	ok(main.player.sex == oth and not main.player.outfit.top in Game.SWIM_WEAR, "at the port, no swimwear of the other sex: its usual clothes")
	h._cycle("sex", 1)
	ok(main.player.sex == sex and main.player.outfit.top == Game.SWIM_SHOP[sex][0] and main.player.outfit.bottom == Game.SWIM_SHOP[sex][2],
		"and back in swimwear: this sex's swimwear on again")
	await _stand(Vector2(282, 260))
	h.use_spot()
	await wait(0.4)
	await shot("ferry_ok")
	await h._take_ferry("island")
	await wait(1.2)
	ok(Game.on_island and Game.coins == c0 - Game.FERRY_FARE and main.zone == "island", "in swimwear: the ferry takes the fare and lands on the island")
	ok(main.player.barefoot, "barefoot on the island")
	ok(_arrows() == 0, "no road arrows on the island")
	var npcs_ok: bool = not main.npcs.is_empty()
	for n in main.npcs:
		npcs_ok = npcs_ok and n.barefoot and str(n.outfit.get("top", "")) in Game.SWIM_WEAR and str(n.outfit.get("bottom", "")) in Game.SWIM_WEAR
	ok(npcs_ok, "the island's people are barefoot in swimwear")
	var sg := _signs()
	ok(sg.get("beach_bar", 0) == 2 and sg.get("sunbed", 0) == 2 and sg.get("surf", 0) == 1 and sg.get("ferry_back", 0) == 1,
		"the island's places have their signs: %s" % sg)
	await shot("island")
	await _night_shot("island")
	# ---- no way off but the ferry
	main.travel("downtown")
	await wait(1.0)
	ok(main.zone == "island" and main.travel_block("plaza") != "", "the taxi does not leave the island")
	ok(not h._ward_allowed("top", Catalog.default_outfit(sex).top) and h._ward_allowed("top", Game.SWIM_SHOP[sex][0]),
		"the wardrobe offers only swimwear on the island")
	# ---- changing sex on the island: into the swimwear of the other sex (owner: could not change into a bikini there)
	var other: String = "female" if sex == "male" else "male"
	h._cycle("sex", 1)
	ok(main.player.sex == sex, "no swimwear of the other sex yet: the sex stays (a word says where to buy it)")
	Game.owned.append(Game.SWIM_SHOP[other][1])
	Game.owned.append(Game.SWIM_SHOP[other][3])
	h._cycle("sex", 1)
	ok(main.player.sex == other and main.player.outfit.top == Game.SWIM_SHOP[other][1] and main.player.outfit.bottom == Game.SWIM_SHOP[other][3]
		and main.player.has_pose("recline", "west"), "with it: the other sex in its swimwear (%s)" % [main.player.outfit])
	await shot("other_sex")
	h._cycle("sex", 1)
	ok(main.player.sex == sex and main.player.outfit.top in Game.SWIM_WEAR and main.player.outfit.bottom in Game.SWIM_WEAR,
		"and back, still in swimwear (%s)" % [main.player.outfit])
	# ---- the beach bar
	await _stand(Vector2(133, 262))
	ok(main.spot.size() > 1 and main.spot[1] == "beach_bar", "at the beach bar: its button")
	h.use_spot()
	await wait(0.5)
	ok(h.sheet.visible, "the bar's menu opens")
	await shot("bar_menu")
	h.close_panels()
	c0 = Game.coins
	var h0: float = Game.hunger
	main.drink("drink_coconut")
	await wait(0.3)
	ok(Game.coins == c0 - Game.DRINKS.drink_coconut.price and absf(Game.hunger - minf(100.0, h0 + Game.DRINKS.drink_coconut.food)) < 0.5
		and main.player.action == "drink", "a coconut: paid, fuller, the sip (%d -> %d coins, %.1f -> %.1f full, pose %s)" % [c0, Game.coins, h0, Game.hunger, main.player.action])
	await shot("drink")
	c0 = Game.coins
	main.drink("drink_mango")
	ok(Game.coins == c0, "a second drink at once: wait a moment, nothing paid")
	await wait(1.6)
	# ---- the lounger
	await _stand(Vector2(40, 262))
	ok(main.spot.size() > 1 and main.spot[1] == "sunbed", "at the lounger: its button")
	c0 = Game.coins
	h.use_spot()
	await wait(0.4)
	ok(main.player.lying and main.player.position == main.lounger_at(main.LOUNGERS[38][0]) and main.player.action == "recline"
		and is_equal_approx(main.player._body.rotation, Avatar.RECLINE_TILT) and Game.coins == c0,
		"reclined on the lounger (pose %s), along its seat, free" % main.player.action)
	# on the chair, not over it (22 Dec: everyone floated 17 px over the loungers): under the feet of the reclined
	# frame and a little above, the island's picture where it is on screen shows the lounger's wood, not the sand
	# or the bushes behind (wood is a red brown: red well over green)
	var pic: Image = main._day_sprite.texture.get_image()
	for z in main.LOUNGERS:
		for p in main.LOUNGERS[z]:
			var w: Vector2 = main.lounger_at(p) - main._day_sprite.position
			var wood := 0
			for dy in [-8, -4, -2]:
				var c := pic.get_pixel(int(w.x), int(w.y) + dy)
				if c.r8 - c.g8 > 40 and c.g8 > c.b8 - 8 and c.a > 0.9:
					wood += 1
			ok(wood == 3, "the lounger at %s: the reclined body rests on its wood (%d of 3)" % [p, wood])
	ok(h.spot_btn.text.contains("ลุก"), "on it, its button gets up: %s" % h.spot_btn.text)
	await shot("sunbed")
	Input.action_press("ui_right")
	await wait(0.3)
	Input.action_release("ui_right")
	await wait(0.2)
	ok(not main.player.lying and main.player.position.y > 240.0 and main.player.action == "",
		"walking gets up off the lounger, back on the sand, standing")
	await _stand(Vector2(40, 262))
	c0 = Game.coins
	h.use_spot()
	await wait(0.4)
	ok(main.player.lying and Game.coins == c0, "back on the lounger: free again, no waiting")
	await wait(1.0)
	ok(main.player.lying, "it lasts as long as you like (no timer gets you up)")
	h.use_spot()
	await wait(0.2)
	ok(not main.player.lying and main.player.position == Vector2(40, 262) and h.spot_btn.text.contains("ฟรี"),
		"its button gets up, back where they stood; then it offers the lounger again: %s" % h.spot_btn.text)
	# the two in the middle: the nearest one nobody lies on
	await _stand(Vector2(272, 262))
	ok(main.spot.size() > 1 and main.spot[1] == "sunbed", "at the middle loungers: their button")
	var other_guest := Avatar.new()
	other_guest.position = main.lounger_at(main.LOUNGERS[272][0])
	other_guest.lying = true
	main.peers["test_guest"] = other_guest
	main.sunbathe()
	await wait(0.3)
	ok(main.player.lying and main.player.position == main.lounger_at(main.LOUNGERS[272][1]), "someone on the nearer lounger: the other one")
	await shot("sunbed_middle")
	main._get_up()
	main.peers.erase("test_guest")
	other_guest.free()
	main.sunbathe()
	await wait(0.3)
	ok(main.player.position == main.lounger_at(main.LOUNGERS[272][0]), "both free: the nearer one")
	main._get_up()
	# ---- the surfboard: a rental of its own, right off the lounger
	await _stand(Vector2(356, 264))
	ok(main.spot.size() > 1 and main.spot[1] == "surf", "at the surf place: its button")
	c0 = Game.coins
	h.use_spot()
	await wait(0.6)
	ok(main.player.surfing and main.player.position.y == main.SURF_Y and main.player.action == "surf" and Game.coins == c0 - Game.SURF_PRICE,
		"out on the waves on the board, paid")
	ok(not h.spot_btn.visible, "no button over the rider out on the waves")
	await shot("surf")
	# riding, not standing still (owner: "โดดๆลอยๆไปมาตามคลื่น"): along the sea and back, facing the way it goes, up in
	# hops; the rider's own place stays put (the spot everyone else knows); the board and the name ride along
	var at: Vector2 = main.player.position
	var xs := []
	var ys := []
	var dirs := {}
	var shots_taken := {}
	var board_with := true
	for i in 60:
		await wait(0.1)
		xs.append(main.player.ride_off.x)
		ys.append(main.player.ride_off.y)
		dirs[main.player.dir] = true
		board_with = board_with and absf(main.player._board.position.x - main.player.ride_off.x) < 1.0 \
			and main.player._name_label.position.x == -70.0 + main.player.ride_off.x
		if i == 14:
			await shot("surf_ride")
		if main.player.ride_off.y < -8.0 and not shots_taken.has("hop"):
			shots_taken["hop"] = true
			await shot("surf_hop")

	ok(xs.max() - xs.min() > 40.0 and dirs.has("east") and dirs.has("west"),
		"glides along the sea and back (%d..%d px), facing the way it goes %s" % [xs.min(), xs.max(), dirs.keys()])
	ok(ys.min() < -6.0 and main.player.hops >= 1, "hops up off the wave (%d px up, %d hops)" % [-ys.min(), main.player.hops])
	# the landing splash, seen with the buttons out of the way
	h.visible = false
	var kids_before: Array = main.player.get_children()
	main.player._splash(main.player.ride_off)
	ok(main.player.get_children().filter(func(c): return not kids_before.has(c) and c is Sprite2D and c.texture \
		and c.texture.resource_path.ends_with("island_surf_splash.png")).size() == 1, "a hop lands in a splash")
	await wait(0.32)
	await shot("surf_splash")
	h.visible = true
	await wait(0.6)
	await get_tree().physics_frame
	ok(absf(main.cam.position.x - (at.x + main.player.ride_off.x)) <= 2.0,
		"the camera rides along across (aims at %d, the rider at %d)" % [main.cam.position.x, at.x + main.player.ride_off.x])
	ok(main.player.position == at and board_with, "the rider's place stays put (%s -> %s); the board and the name ride along (%s)" % [at, main.player.position, board_with])
	main.player.set_motion("east", false)
	main.player.set_motion("west", false)
	ok(main.player.surfing, "told to face a way (what others hear) the ride keeps going")
	c0 = Game.coins
	main.sunbathe()
	ok(Game.coins == c0 and main.player.surfing, "one at a time: no lounger while surfing")
	main._get_up()
	ok(not main.player.surfing and main.player.position == Vector2(356, 264) and main.player.action == ""
		and main.player.ride_off == Vector2.ZERO and main.player._body.position == Vector2.ZERO and main.player._body.rotation == 0.0
		and main.player._name_label.position == Vector2(-70, -57), "back on the sand after, standing where they stand")
	ok(h.spot_btn.visible and h.spot_btn.text.contains("ฟรีอีก"), "back on the sand: the button again, counting down the board's time left: %s" % h.spot_btn.text)
	c0 = Game.coins
	main.go_surf()
	ok(main.player.surfing and Game.coins == c0, "back on the board in its time: free, no waiting")
	main._get_up()
	# ---- the sea fish off the pier
	Game.add_item("rod", 1)
	Game.add_item("bait", 10)
	await _stand(Vector2(540, 262))
	ok(main.spot.size() > 1 and main.spot[1] == "sea_fish" and h._fish_bar.visible and not h.spot_btn.visible,
		"by the pier: the fishing buttons")
	h._fish_cast()
	await wait(0.3)
	ok(main.fishing, "cast off the island")
	await shot("sea_fish")
	var sea_ids: Array = Game.FISH_SEA.map(func(f): return f[0])
	var before: Dictionary = Game.storage.duplicate()
	h._fish_state = "bite"
	await h._fish_pull()
	var got := ""
	for id in Game.storage:
		if int(Game.storage[id]) > int(before.get(id, 0)) and id != "bait":
			got = id
	ok(got == "" or got in sea_ids, "the catch is a sea fish: %s" % got)
	await wait(0.5)
	main.stop_fishing()
	h._fish_state = ""
	await _stand(Vector2(300, 262))
	ok(not h._fish_bar.visible, "away from the pier: no fishing buttons")
	# ---- portrait
	get_window().size = Vector2i(412, 860)
	await wait(0.8)
	await _stand(Vector2(440, 262))
	await shot("portrait_bar")
	get_window().size = Vector2i(1280, 720)
	await wait(0.6)
	# ---- a reload on the island opens there; the ferry back is free
	ok(main._start_zone() == "island", "a reload on the island opens on the island")
	await _stand(Vector2(606, 262))
	ok(main.spot.size() > 1 and main.spot[1] == "ferry_back", "at the boat: its button")
	c0 = Game.coins
	await h._take_ferry("port")
	await wait(1.2)
	ok(main.zone == "port" and not Game.on_island and Game.coins == c0 and not main.player.barefoot, "back to the port for free, shoes on")
	ok(main._start_zone() == "downtown", "a reload off the island opens downtown")
	# ---- the cage takes you off the island
	Game.on_island = true
	main._build_zone("island")
	await wait(0.6)
	main.travel("jail")
	await wait(1.0)
	ok(main.zone == "jail" and not Game.on_island, "the cage takes you off the island")
	# ---- every island pose for both sexes, with any hair or hat
	for sx in ["male", "female"]:
		var a := Avatar.new()
		add_child(a)
		var missing := []
		for hair in Catalog.items[sx]["hair"]:
			var o := _swim_on(sx)
			o["hair"] = hair
			a.setup(sx, o, "x")
			a.barefoot = true
			if not a.has_pose("surf", "west") or not a.has_pose("drink", "south"):
				missing.append(hair)
		for top in Game.SWIM_SHOP[sx].slice(0, 2):
			for bottom in Game.SWIM_SHOP[sx].slice(2, 4):
				var o2 := _swim_on(sx)
				o2["top"] = top
				o2["bottom"] = bottom
				a.setup(sx, o2, "x")
				a.barefoot = true
				if not a.has_pose("surf", "west") or not a.has_pose("drink", "south") or not a.has_pose("walk", "west"):
					missing.append(top + "+" + bottom)
		a.queue_free()
		ok(missing.is_empty(), "%s: surf and drink frames for every hair and swim piece: missing %s" % [sx, missing])
	print("ISLANDCHECK " + ("PASS" if bad == 0 else "FAIL %d" % bad))
	get_tree().quit(1 if bad else 0)
