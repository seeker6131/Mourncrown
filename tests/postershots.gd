extends Node
## clean landscape gameplay pictures for posters (user://shots/poster_*.png): busy plaza, shop, farm, fishing, VIP
const LINES := ["หวัดดีทุกคน", "ชุดสวยมาก!", "ไปตกปลากัน", "มาเป็นเพื่อนกันนะ", "555", "เจอกันที่สวน", "ว้าว", "ขายผักจ้า", "ใครไปฟาร์มบ้าง"]
const NAMES := ["มะปราง", "ต้นกล้า", "น้ำหวาน", "ภูผา", "แพรวา", "บอส", "ใบเตย", "ข้าวปั้น", "มินนี่", "ขนมปัง", "ฟ้าใส", "โอ๊ต", "ชมพู่", "ก้อง", "ปาย", "มิว"]
var main
var extra: Array = []
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _clear() -> void:
	for n in extra:
		if is_instance_valid(n):
			n.queue_free()
	extra.clear()
	for c in main.hud.chat_feed.get_children():
		c.queue_free()
func _shot(n: String) -> void:
	for c in main.hud.chat_feed.get_children():   # the chat log on the left would cover the street
		c.visible = false
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/poster_%s.png" % [d, n])
func _people(count: int, x0: float, x1: float, fancy := false) -> void:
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
		a.set_motion(["south", "east", "west"].pick_random(), false)
		extra.append(a)
	await wait(0.3)
	for i in mini(count, 6):
		extra[i * 2 % count].say(LINES[i % LINES.size()], 3.0)
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.6)
	get_window().size = Vector2i(1280, 720)
	Prefs.zoom = 2
	main.apply_display()
	await wait(0.5)
	var pl: Avatar = main.player
	pl.sex = "female"
	pl.outfit = {"hair": "hair_long_black", "top": "top_sundress_yellow", "bottom": "bottom_skirt_blue", "shoes": "shoes_maryjane_red", "hat": "hat_flowercrown", "back": "wings_fairy_pink", "bubble": "bubble_heart"}
	pl.display_name = "ไอซ์"
	pl.refresh()
	Game.coins = 12500
	Game.gold = 40
	Game.hunger = 86.0
	Game.aggression = 0.0
	main.hud.refresh_money()
	# 1. the plaza, full of people
	main.travel("plaza")
	await wait(1.2)
	main.hud.close_panels()
	pl.position = Vector2(main.cam.get_screen_center_position().x if main.cam else 320, main.walk_max - 20)
	await _people(26, pl.position.x - 300, pl.position.x + 300)
	pl.say("ยินดีต้อนรับสู่ Life City!", 3.0)
	await wait(0.8)
	await _shot("plaza")
	# 2. downtown street life
	_clear()
	main.travel("downtown")
	await wait(1.2)
	main.hud.close_panels()
	await _people(12, pl.position.x - 280, pl.position.x + 280)
	pl.say("ไปช้อปปิ้งกัน~", 3.0)
	await wait(0.8)
	await _shot("downtown")
	# 3. the clothes shop, trying something on
	Game.coins = 12500
	main.hud.open_boutique("shop")
	main.hud._bq_tab = "fantasy"
	main.hud._sync_boutique()
	await wait(0.4)
	var tiles: Array = main.hud._bq_grid.get_children().filter(func(c): return c is Button)
	if tiles.size() > 2:
		tiles[2].pressed.emit()
	await wait(0.5)
	await _shot("shop")
	main.hud.close_panels()
	# 4. the farm, crops growing
	_clear()
	main.travel("farm")
	await wait(1.2)
	main.hud.close_panels()
	var ks: Array = Game.CROPS.keys()
	for i in Game.plots.size():
		Game.plots[i].crop = ks[i % ks.size()]
		Game.plots[i].growth = [100.0, 70.0, 40.0, 100.0][i % 4]
		Game.plots[i].water = 80.0
	main.refresh_farm()
	await wait(1.0)
	pl.say("ผักโตแล้ว เก็บได้!", 3.0)
	await wait(0.6)
	await _shot("farm")
	# 5. fishing with friends
	_clear()
	main.travel("fishing")
	await wait(1.2)
	main.hud.close_panels()
	Game.add_item("rod", 1)
	Game.add_item("bait", 5)
	await _people(7, pl.position.x - 250, pl.position.x + 250)
	main.start_fishing()
	pl.say("ได้ปลาตัวใหญ่แน่วันนี้!", 3.0)
	await wait(2.5)
	await _shot("fishing")
	main.stop_fishing()
	# 6. the VIP street, dressed up
	Game.vip_pass = true
	_clear()
	main.travel("vip")
	await wait(1.2)
	main.hud.close_panels()
	pl.outfit = {"hair": "hair_bob_pink", "top": "top_eveningdress_red", "shoes": "shoes_boots_black", "back": "wings_angel_white_f", "bubble": "bubble_vip"}
	pl.refresh()
	await _people(10, pl.position.x - 260, pl.position.x + 260, true)
	pl.say("ย่านหรู VIP ✨", 3.0)
	await wait(0.8)
	await _shot("vip")
	print("POSTERSHOTS DONE")
	get_tree().quit()
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	Prefs.orientation = "landscape"
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
