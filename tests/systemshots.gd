extends Node
## clean gameplay pictures for the promo images of each system (user://shots/sys_*.png, 1280x720): the clothes
## shop and the salon, fishing, the farm and its pen, O-X, food, the bank, fainting and the ambulance, the cage,
## the taxi, the sign at the end of the street, and the open beta's lottery stall and the suburb's houses for the roadmap. The chat log is hidden (it would cover the street), money looks like a real player's, no test names.
## Everything shown is the real game's own screens; only the moment is set up (a bite, a catch, a game of O-X).
const LINES := ["หวัดดีทุกคน", "ชุดสวยมาก!", "ไปตกปลากัน", "มาเป็นเพื่อนกันนะ", "555", "เจอกันที่สวน", "ว้าว", "ขายผักจ้า", "ใครไปฟาร์มบ้าง"]
## not the townsfolk's names (main.NPC_NAMES): two people with one name in a picture would look like a bug
const NAMES := ["มินนี่", "ขนมปัง", "ชมพู่", "ก้อง", "ปาย", "มิว", "เมย์", "พิม", "ฝน", "นัท", "แบม", "ดิว", "ต้นข้าว", "ปั้นแป้ง", "กุ๊กไก่", "จูน"]
var main
var extra: Array = []
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _clear() -> void:
	for n in extra:
		if is_instance_valid(n):
			n.queue_free()
	extra.clear()
func _shot(n: String) -> void:
	for c in main.hud.chat_feed.get_children():   # the chat log on the left would cover the street
		c.visible = false
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/sys_%s.png" % [d, n])
	print("shot ", n)
## the townsfolk's chatter would sit half under a window: their bubbles go for this picture
func _hush() -> void:
	for n in main.npcs:
		if is_instance_valid(n) and n._bubble and is_instance_valid(n._bubble):
			n._bubble.visible = false     # a freed node stays drawn until the end of the frame
			n._bubble.queue_free()
func _zoom(z: int) -> void:
	Prefs.zoom = z
	main.apply_display()
	await wait(0.4)
func _people(count: int, x0: float, x1: float, fancy := false, gap := 0.0) -> void:
	_clear()
	var styles: Array = Catalog.bubbles.keys()
	for i in count:
		var a := Avatar.new()
		main.world.add_child(a)
		var sx: String = ["male", "female"][i % 2]
		var o: Dictionary = Catalog.random_outfit(sx)
		if fancy or randf() < 0.5:
			o["bubble"] = styles.pick_random()
		a.setup(sx, o, NAMES[i % NAMES.size()], Catalog.HAIR_TINTS.pick_random() if randf() < 0.4 else Color.WHITE)
		a.position = Vector2(randf_range(x0, x1), randf_range(main.WALK_MIN_Y + 6, main.walk_max - 4))
		while gap > 0.0 and absf(a.position.x - main.player.position.x) < gap:   # nobody stands in front of the player
			a.position.x = randf_range(x0, x1)
		a.set_motion(["south", "east", "west"].pick_random(), false)
		extra.append(a)
	await wait(0.3)
## the townsfolk near the player step aside and stay there a while: a rod held out over the pier needs the room
func _room(r: float) -> void:
	var px: float = main.player.position.x
	for n in main.npcs:
		if not is_instance_valid(n):
			continue
		if absf(n.position.x - px) < r:
			var side := 1.0 if n.position.x >= px else -1.0
			n.position.x = clampf(px + side * randf_range(r + 10.0, r + 160.0), 30.0, main.world_w - 30.0)
			if absf(n.position.x - px) < r:            # pushed against the end of the street: the other side
				n.position.x = px - side * randf_range(r + 10.0, r + 160.0)
		main.npc_hold(n, 30.0, false)
func _go(z: String, x: float) -> void:
	_clear()
	main.hud.close_panels()
	main.travel(z)
	await wait(1.2)
	main.hud.close_panels()
	main.player.position.x = x
	await wait(0.5)
func _tiles() -> Array:
	return main.hud._bq_grid.get_children().filter(func(c): return c is Button and not c.is_queued_for_deletion())
func _bq_tap(k: int) -> void:
	var t := _tiles()
	if t.size() > k:
		t[k].pressed.emit()
	await wait(0.4)

func _ready() -> void:
	seed(20261225)
	Game.reset_game(); Game.onboarded = true
	Prefs.orientation = "landscape"
	Prefs.ui_size = 0
	Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.6)
	get_window().size = Vector2i(1280, 720)
	await _zoom(2)
	var pl: Avatar = main.player
	var h = main.hud
	pl.sex = "female"
	pl.outfit = {"hair": "hair_long_black", "top": "top_sundress_yellow", "bottom": "bottom_skirt_blue", "shoes": "shoes_maryjane_red", "hat": "hat_flowercrown", "bubble": "bubble_heart"}
	pl.display_name = "ไอซ์"
	pl.refresh()
	Game.coins = 12500
	Game.hunger = 86.0
	Game.aggression = 0.0
	h.refresh_money()
	main._compliment_cd = 1e9        # townsfolk praising the outfit would put half a speech bubble over the panels

	# ---- the clothes shop: every tier, try a few pieces on the model before buying
	await _go("downtown", 100)
	for t in ["S", "SS", "SSS"]:
		h.open_boutique("shop")
		h._bq_tab = t
		h._sync_boutique()
		await wait(0.4)
		await _bq_tap(1)
		await _bq_tap(3)
		_hush()                      # a townsperson's bubble cut off by the frame would look broken
		await _shot("shop_" + t)
		h.close_panels()
	# ---- the salon: hair styles and colours
	await _go("downtown", 422)
	h.open_boutique("salon")
	await wait(0.4)
	await _bq_tap(4)
	await _shot("salon_hair")
	h._bq_tab = "tint"
	h._sync_boutique()
	await wait(0.4)
	await _bq_tap(1)
	await _shot("salon_tint")
	h.close_panels()

	# ---- fishing at the pier, the sea in view: a bite, then a catch, then some junk
	for zz in [1, 2]:
		await _go("fishing", 330)
		await _zoom(zz)
		Game.add_item("rod", 1)
		Game.add_item("bait", 20)
		await _people(6, pl.position.x - 250, pl.position.x + 250, false, 90.0)   # nobody in front of the rod
		_room(90.0)
		extra[1].say("วันนี้ปลากินดี", 3.0)
		extra[4].say("ได้ปลาทองยัง", 3.0)
		h._fish_cast()
		await wait(1.2)
		h._fish_state = "bite"
		h._fish_t = 99.0
		h._fish_label.text = "ปลากินเบ็ด! กด ดึง! เร็ว!"
		main.bobber_bite(true)
		await wait(0.5)
		await _shot("fish_bite_z%d" % zz)
		await wait(3.0)               # the others have stopped talking: nothing covers the catch
		# what the game does when the server says it is a red snapper (hud._fish_pull)
		h._fish_state = "reel"
		Game.add_item("fish_snapper", 1)
		pl.say("ได้%sแล้ว!" % Game.item_name("fish_snapper"))
		h._fish_end("ได้%s! (ขายได้ %d เหรียญ)" % [Game.item_name("fish_snapper"), Game.ITEMS["fish_snapper"].sell])
		await wait(0.5)
		await _shot("fish_catch_z%d" % zz)
		await wait(4.5)
		h._fish_cast()
		await wait(0.8)
		h._fish_state = "reel"
		Game.add_item("fish_junk_boot", 1)
		var m: String = Game.FISH_LINES["fish_junk_boot"][0]
		pl.say(m)
		h._fish_end("%s (ขายได้ %d เหรียญ)" % [m, Game.ITEMS["fish_junk_boot"].sell])
		await wait(3.0)               # the toast saying the same words has faded (2.8 s); the bubble stays 4 s
		await _shot("fish_junk_z%d" % zz)
		await wait(2.0)
	await _zoom(2)

	# ---- the farm: a field of crops at every stage, animals in the pen
	await _go("farm", 330)
	while Game.plots.size() < 21:
		Game.plots.append(Game.new_plot())
	var ks: Array = Game.CROPS.keys()
	for i in Game.plots.size():
		Game.plots[i].crop = ks[(i / 3) % ks.size()]
		Game.plots[i].growth = [100.0, 75.0, 45.0, 100.0, 20.0, 100.0, 60.0][i % 7]
		Game.plots[i].water = 80.0
	Game.animals.clear()
	for k in ["chicken", "chicken", "chicken", "pig", "cow", "dog"]:
		Game.animals.append({"kind": k, "age": 1.0, "health": 100.0, "food": 100.0, "sick": false, "product": 0.0, "id": randi()})
	main.refresh_farm()
	await _zoom(1)
	pl.position = Vector2(330, main.walk_max - 6)
	await wait(1.0)
	pl.say("ผักโตแล้ว เก็บได้!", 3.0)
	await wait(0.4)
	await _shot("farm_wide")
	await wait(3.0)
	await _zoom(2)
	pl.position.x = 250
	await wait(1.0)
	await _shot("farm_near")
	pl.position.x = 470
	Game.pen_dirt = 0.0
	for a in Game.animals:
		if a.kind in ["chicken", "cow"]:
			a.product = 1.0           # eggs and milk to collect
	main.refresh_farm()
	await wait(0.6)
	await _shot("pen_field")
	h.use_spot()
	await wait(0.5)
	await _shot("pen")
	h._sheet_scroll.scroll_vertical = 100000
	await wait(0.3)
	await _shot("pen_mine")
	h.close_panels()

	# ---- O-X at the park table: a player stands near, a game is on
	await _go("park", 500)
	await _people(5, pl.position.x - 280, pl.position.x + 280, false, 130.0)   # room for the player and ส้มโอ
	var p := Avatar.new()
	main.world.add_child(p)
	p.setup("female", {"hair": "hair_bob_pink", "top": "top_sundress_yellow", "shoes": "shoes_maryjane_red", "bubble": "bubble_heart"}, "ส้มโอ")
	p.position = pl.position + Vector2(44, 0)
	p.set_meta("peer", "pz")
	main.peers["pz"] = p
	extra.append(p)
	await wait(0.3)
	h.open_person_menu(p)
	await wait(0.4)
	_hush()
	await _shot("person_menu")
	h.close_person_menu()
	h.on_ox({"t": "ox", "g": {"b": ["X", "O", "", "", "X", "", "", "O", ""], "turn": "X", "x": "ไอซ์", "o": "ส้มโอ", "bet": 100, "you": "X", "over": "", "left": 18000}})
	await wait(0.4)
	_hush()
	await _shot("ox_mid")
	h.on_ox({"t": "ox", "g": {"b": ["X", "O", "", "", "X", "", "", "O", "X"], "turn": "X", "x": "ไอซ์", "o": "ส้มโอ", "bet": 100, "you": "X", "over": "win", "win": "X", "why": "board", "got": 180, "left": 0}})
	await wait(0.4)
	_hush()
	await _shot("ox_win")
	h.close_panels()
	main.peers.erase("pz")

	# ---- food at the plaza: the restaurant and the sweet shop
	Game.hunger = 34.0
	await _go("plaza", 1170)
	h.use_spot()
	await wait(0.5)
	await _shot("food_restaurant")
	h.close_panels()
	pl.position.x = 890
	await wait(0.6)
	h.use_spot()
	await wait(0.5)
	await _shot("food_bakery")
	h.close_panels()
	Game.hunger = 86.0

	# ---- the bank downtown
	Game.bank_coins = 25000
	await _go("downtown", 247)
	h.use_spot()
	await wait(0.5)
	h._bank_amt = 5000
	h._bank_update()
	await wait(0.3)
	await _shot("bank")
	h.close_panels()

	# ---- the taxi
	h.call_taxi()
	await wait(0.8)
	await _shot("taxi")
	h.close_panels()

	# ---- walking on: the end of the street, its arrow naming the zone next door that way (no list to choose from)
	await _go("plaza", 1196)
	await _zoom(2)
	await _people(3, 976, 1076, false, 44)     # left of the part the promo crops, so nobody stands half in it
	_hush()
	pl.set_motion("east", false)
	await wait(0.4)
	await _shot("edge_sign")

	# ---- hungry to the last drop: faint on the street, the ambulance comes
	await _go("downtown", 320)
	await _zoom(1)
	Game.hunger = 0.5
	Game.simulate(10)
	await wait(4.0)                  # the toast has gone: the fainted box and its button stay
	await _shot("fainted")
	main.call_ambulance()
	await wait(1.4)
	await _shot("ambulance")
	await wait(2.5)
	await _zoom(2)

	# ---- fights get you put in the cage: pick up litter in the park or pay bail
	for i in 4:
		Game.record_brawl()
	main.travel("jail")
	await wait(1.4)
	await _shot("jail")
	await wait(3.0)
	await _shot("jail_b")

	# ---- the roadmap picture (tools/promo): the open beta's lottery stall in the park (the clock set to 1 Jan 2027:
	# Game.OPENS) and the suburb's houses for the village update. Scenery only: the buttons are hidden.
	Game.jailed = false
	Game.aggression = 0.0
	await _zoom(1)
	Net._clock_off = float(Game.OPENS.lotto) + 3600.0 - Time.get_unix_time_from_system()
	await _go("park", 236)
	h.root.visible = false
	pl.set_motion("west", false)
	await _people(3, 280, 600, false, 60)
	await wait(1.0)
	await _shot("rm_lotto")
	Net._clock_off = 0.0
	await _go("suburb", 330)
	h.root.visible = false
	await _people(2, 380, 620, false, 60)
	await wait(1.0)
	await _shot("rm_suburb")
	h.root.visible = true
	print("SYSTEMSHOTS DONE")
	get_tree().quit()
