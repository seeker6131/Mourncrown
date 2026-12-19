extends Node
## one promo picture: the plaza packed with players in their best outfits (user://shots/promo_plaza.png), no HUD
const LINES := ["หวัดดีทุกคน!", "ชุดสวยมาก!", "ไปตกปลากัน", "มาเป็นเพื่อนกันนะ", "555+", "ชุดนี้ SSS เลยนะ", "ว้าวว", "ใครไปฟาร์มบ้าง", "เจอกันที่น้ำพุ", "ถ่ายรูปกัน!"]
const NAMES := ["มะปราง", "ต้นกล้า", "น้ำหวาน", "ภูผา", "แพรวา", "บอส", "ใบเตย", "ข้าวปั้น", "มินนี่", "ขนมปัง", "ฟ้าใส", "โอ๊ต", "ชมพู่", "ก้อง", "ปาย", "มิว", "จูน", "เก่ง", "แพท", "ต้า", "นุ่น", "เบียร์", "ฝน", "ตาล", "อาร์ม", "พลอย", "เจ", "ออม", "ไนซ์", "บีม"]
const FANCY := {"male": ["top_royal_crimson", "top_starlight_navy", "top_tuxedo_black", "top_varsity_white", "top_blazer_navy"],
	"female": ["top_crystal_gown", "top_phoenix_gown", "top_eveningdress_red", "top_frilly_pink", "top_sundress_yellow"]}
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	seed(int(OS.get_environment("PROMO_SEED")) if OS.get_environment("PROMO_SEED") != "" else 7)
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.6)
	get_window().size = Vector2i(1920, 1080)
	Prefs.zoom = 1
	main.apply_display()
	main.travel("plaza")
	await wait(1.2)
	main.hud.close_panels()
	var pl: Avatar = main.player
	pl.sex = "female"
	pl.outfit = {"hair": "hair_long_black", "top": "top_phoenix_gown", "bottom": "bottom_skirt_black", "shoes": "shoes_maryjane_red", "hat": "hat_flowercrown", "back": "wings_fairy_pink"}
	pl.display_name = "ไอซ์"
	pl.refresh()
	var cx: float = main.cam.get_screen_center_position().x if main.cam else 320.0
	pl.position = Vector2(cx, main.walk_max - 26)
	await wait(0.4)
	cx = main.cam.get_screen_center_position().x
	var styles: Array = Catalog.bubbles.keys()
	var crowd: Array = []
	var n := 30
	for i in n:
		var a := Avatar.new()
		main.world.add_child(a)
		var sx: String = ["male", "female"][i % 2]
		var o: Dictionary = Catalog.random_outfit(sx)
		if i % 3 == 0:
			o["top"] = FANCY[sx].pick_random()
		if randf() < 0.6:
			o["bubble"] = styles.pick_random()
		a.setup(sx, o, NAMES[i % NAMES.size()], Catalog.HAIR_TINTS.pick_random() if randf() < 0.4 else Color.WHITE)
		# spread evenly over the screen, back to front, with a little jitter
		var col := i % 10
		var row := i / 10
		a.position = Vector2(cx - 300 + col * 66 + randf_range(-14, 14) + (33 if row % 2 else 0), main.WALK_MIN_Y + 14 + row * ((main.walk_max - main.WALK_MIN_Y - 14) / 2.0) + randf_range(-5, 5))
		if absf(a.position.x - pl.position.x) < 30 and absf(a.position.y - pl.position.y) < 14:
			a.position.x += 44
		a.set_motion(["south", "east", "west", "south"].pick_random(), false)
		crowd.append(a)
	await wait(0.4)
	for i in 3:
		crowd[i * 7 + 2].play_action("wave", 6.0)
	# speakers spread out so their bubbles do not cover each other, clear of the screen edges and the player
	var talkers := []
	var sorted := crowd.duplicate()
	sorted.sort_custom(func(p, q): return p.position.x < q.position.x)
	for a in sorted:
		if a.position.x - cx > 190 or a.position.x - cx < -250 or absf(a.position.x - pl.position.x) < 90:
			continue
		if talkers.is_empty() or a.position.x - talkers[-1].position.x > 95:
			talkers.append(a)
	for i in talkers.size():
		talkers[i].say(LINES[i % LINES.size()], 8.0)
	pl.say("ยินดีต้อนรับสู่ Life City!", 8.0)
	main.hud.chrome.visible = false
	for nd in main.front.get_children():      # the "go elsewhere" arrows at the street ends
		if nd.has_meta("exit_arrow"):
			nd.visible = false
	for c in main.hud.chat_feed.get_children():
		c.visible = false
	await wait(0.9)
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/promo_plaza.png" % d)
	print("PROMO saved")
	get_tree().quit()
