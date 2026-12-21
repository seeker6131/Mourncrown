extends Node
## The mine (opens with the open beta), offline: past the checkpoint on the left; its tunnels and the tools shop;
## no pickaxe, no swing; a swing a second at most; a rock takes its kind's swings, then its ore is in the bag and a
## new rock stands there; every swing costs fullness and wears the pickaxe (it breaks after PICK_HITS); too hungry
## or a full storage stops the digging; the shop sells pickaxes and buys the ore back. Every rock and button can
## be tapped (32 px and more) in portrait and landscape; shots of each.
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
func _stand(x: float) -> void:
	h.close_panels()
	main.player.position = Vector2(x, 262)
	await wait(0.3)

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
	ok(Game.zone_open("mine") and main.route()[0] == "mine", "the open beta: the mine is the left end of the city")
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
	await shot("zone")
	# no pickaxe
	await _stand(76)
	ok(not main.spot.is_empty() and main.spot[1] == "mine_dig" and h.spot_btn.visible, "at the tunnel: the place button")
	h.use_spot()
	await wait(0.4)
	ok(h.sheet.visible and h._sheet_title.text == h.MINE_TITLE and Game.mine_rocks().size() == Game.MINE_SLOTS, "the tunnel opens with %d rocks" % Game.MINE_SLOTS)
	var rocks0 := Game.mine_rocks().duplicate(true)
	h._mine_swing(0)
	await wait(0.2)
	ok(Game.mine_rocks()[0][1] == rocks0[0][1] and "อีเต้อ" in h._mine_status.text, "no pickaxe: no swing, the window says why")
	await shot("no_pickaxe")
	# the shop
	await _stand(470)
	ok(not main.spot.is_empty() and main.spot[1] == "mine_shop", "at the tools shop")
	h.use_spot()
	await wait(0.4)
	ok(h.sheet.visible and h._sheet_title.text == "ร้านอุปกรณ์เหมือง", "the shop opens")
	Game.buy_item("pickaxe", 1)
	ok(Game.count("pickaxe") == 1 and Game.coins == 2000 - Game.ITEMS.pickaxe.buy, "a pickaxe for %d coins" % Game.ITEMS.pickaxe.buy)
	await shot("shop")
	# digging
	await _stand(370)
	h.use_spot()
	await wait(0.4)
	# the tiles: every rock a big enough target, inside the window
	var tiles: Array = h._mine_tiles
	var win := _rect(h.sheet)
	var small := tiles.filter(func(t): var r := _rect(t.btn); return r.size.x < 32 or r.size.y < 32 or not win.encloses(r))
	ok(tiles.size() == Game.MINE_SLOTS and small.is_empty(), "6 rocks to tap, each at least 32 px, inside the window")
	await shot("tunnel_landscape")
	Game.hunger = 100.0
	var kind := str(Game.mine_rocks()[1][0])
	var need := int(Game.mine_rocks()[1][1])
	var hunger0 := Game.hunger
	h._mine_swing(1)
	h._mine_swing(1)
	h._mine_swing(1)
	h._mine_swing(1)
	await wait(0.1)
	var done := need - int(Game.mine_rocks()[1][1]) if str(Game.mine_rocks()[1][0]) == kind and int(Game.mine_rocks()[1][1]) > 0 else -1
	ok(done >= 1 and done <= Game.MINE_TOKENS - 1 or need <= Game.MINE_TOKENS - 1, "four taps at once: at most %d swings count (%d of a %d-swing rock)" % [Game.MINE_TOKENS - 1, done, need])
	# break rock 2 (wait out the swing clock between swings) and count its ore
	await wait(3.5)
	kind = str(Game.mine_rocks()[2][0])
	need = int(Game.mine_rocks()[2][1])
	var ore := "ore_" + kind
	var had := Game.count(ore)
	var wear0 := int(Game.mine.get("wear", 0))
	hunger0 = Game.hunger
	for k in need:
		h._mine_swing(2)
		await wait(1.05)
	ok(Game.count(ore) == had + 1, "a %s rock: %d swings, one %s in the bag" % [kind, need, Game.item_name(ore)])
	ok(int(Game.mine_rocks()[2][1]) > 0, "a new rock stands in its place (%s)" % Game.mine_rocks()[2][0])
	var used := hunger0 - Game.hunger      # the swings' cost, plus the ordinary hunger of those seconds
	ok(used >= need * Game.MINE_HUNGER - 0.01 and used < need * Game.MINE_HUNGER + 0.8 and int(Game.mine.get("wear", 0)) == wear0 + need,
		"fullness %.2f -> %.2f, pickaxe wear %d -> %d" % [hunger0, Game.hunger, wear0, int(Game.mine.get("wear", 0))])
	await shot("dug")
	# the pickaxe breaks
	Game.mine["wear"] = Game.PICK_HITS - 1
	await wait(1.1)
	h._mine_swing(3)
	await wait(0.2)
	ok(Game.count("pickaxe") == 0 and int(Game.mine.wear) == 0, "after %d swings the pickaxe breaks" % Game.PICK_HITS)
	# hungry, full
	Game.add_item("pickaxe", 1)
	Game.hunger = Game.MINE_MIN_HUNGER - 0.5
	await wait(1.1)
	var hp := int(Game.mine_rocks()[4][1])
	h._mine_swing(4)
	await wait(0.2)
	ok(int(Game.mine_rocks()[4][1]) == hp and "หิว" in h._mine_status.text, "too hungry: no swing")
	Game.hunger = 100.0
	Game.storage["crop_corn"] = Game.STORAGE_MAX - Game.storage_total()
	await wait(1.1)
	h._mine_swing(4)
	await wait(0.2)
	ok(int(Game.mine_rocks()[4][1]) == hp and "โกดังเต็ม" in h._mine_status.text, "a full storage: no swing")
	Game.storage.erase("crop_corn")
	# portrait
	get_window().size = Vector2i(720, 1280)
	await wait(0.8)
	h.refresh_sheet()
	await wait(0.4)
	win = _rect(h.sheet)
	small = h._mine_tiles.filter(func(t): var r := _rect(t.btn); return r.size.x < 32 or r.size.y < 32 or not win.encloses(r))
	ok(small.is_empty(), "portrait: every rock still a big enough target inside the window")
	await shot("tunnel_portrait")
	# selling the ore back
	Game.add_item("ore_gold", 3)
	await _stand(470)
	h.use_spot()
	await wait(0.4)
	var c0 := Game.coins
	var n := Game.count("ore_gold")
	Game.sell_item("ore_gold", n)
	ok(Game.coins == c0 + n * Game.ITEMS.ore_gold.sell and Game.count("ore_gold") == 0, "the shop buys ore back at its price")
	await shot("shop_portrait")
	get_window().size = Vector2i(1280, 720)
	# before the open beta: no mine anywhere
	Net._clock_off = float(Game.OPENS.mine) - 3600 - Time.get_unix_time_from_system()
	ok(not Game.zone_open("mine") and main.route()[0] == "immigration" and main.travel_block("mine") != "", "before 1 Jan 2027: the mine is not on the way, travelling there is refused")
	Net._clock_off = 0.0
	print("MINECHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
