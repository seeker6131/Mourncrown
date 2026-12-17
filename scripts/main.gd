extends Node2D
## Main scene: the downtown street gathering plaza (offline phase 0)

const S := "res://assets/sprites/street/"
const GROUND_TOP := 213          # top of the plaza (ground tile 147 px tall, at the bottom of a 360 px screen)
const WALK_MIN_Y := 222          # feet may walk between these y values
const WALK_MAX_Y := 302
const SPEED := 70.0
const SKY := Color("#a8e4ff")

const NPC_NAMES := ["มะปราง", "ต้นกล้า", "ข้าวปั้น", "น้ำหวาน", "บอส", "ใบเตย", "ฟ้าใส", "โอ๊ต"]
const NPC_LINES := ["สวัสดีจ้า", "ชุดสวยจัง ซื้อที่ไหน", "ใครไปตกปลาบ้าง", "ร้อนจัง", "รอรถเมล์อยู่", "แอดเพื่อนกันมั้ย", "วันนี้ผักบุ้งราคาดี", "555+", "หิวข้าว", "ไปร้านทำผมกัน"]

var player: Avatar
var npcs: Array[Avatar] = []
var world: Node2D
var cam: Camera2D
var target = null               # walk target from a tap (Vector2 or null)
var hud: Node
var coins := 1000
var gold := 0
var brawling := false

func _ready() -> void:
	RenderingServer.set_default_clear_color(SKY)
	_build_background()
	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	cam = Camera2D.new()
	add_child(cam)
	cam.make_current()
	get_window().size_changed.connect(_on_window_resized)
	_on_window_resized()

	var save := _load_save()
	player = Avatar.new()
	world.add_child(player)
	player.setup(save.sex, save.outfit, save.name, save.tint)
	player.position = Vector2(320, 262)

	for i in 6:
		var n := Avatar.new()
		world.add_child(n)
		var sx: String = ["male", "female"].pick_random()
		n.setup(sx, Catalog.random_outfit(sx), NPC_NAMES[i])
		n.position = Vector2(randf_range(-200, 900), randf_range(WALK_MIN_Y, WALK_MAX_Y))
		n.set_meta("target", n.position)
		n.set_meta("wait", randf_range(0.5, 3.0))
		npcs.append(n)

	hud = preload("res://scripts/hud.gd").new()
	hud.main = self
	add_child(hud)

func _build_background() -> void:
	# far skyline: moves slowly (0.3)
	_add_layer(Catalog.tex(S + "street_far_skyline_tile.png"), Vector2(0.3, 1.0), GROUND_TOP + 4, 0.0)
	# main buildings: the same speed as the world
	_add_layer(Catalog.tex(S + "street_main_layer.png"), Vector2(1, 1), GROUND_TOP + 4, 0.0)
	# plaza floor + road
	var g := Catalog.tex(S + "street_plaza_ground_tile.png")
	_add_layer(g, Vector2(1, 1), GROUND_TOP + g.get_height(), 0.0)

func _add_layer(t: Texture2D, scroll: Vector2, bottom_y: int, x0: float) -> void:
	var p := Parallax2D.new()
	p.scroll_scale = scroll
	p.repeat_size = Vector2(t.get_width(), 0)
	p.repeat_times = int(ceil(1400.0 / t.get_width())) + 2
	var s := Sprite2D.new()
	s.texture = t
	s.centered = false
	s.position = Vector2(x0, bottom_y - t.get_height())
	p.add_child(s)
	add_child(p)

func _physics_process(delta: float) -> void:
	_update_player(delta)
	_update_npcs(delta)
	var vs := get_viewport().get_visible_rect().size
	cam.position = Vector2(round(player.position.x), round(360.0 - vs.y / (2.0 * cam.zoom.y)))

func _update_player(delta: float) -> void:
	if brawling:
		return
	var v := Vector2.ZERO
	if not hud.typing():
		v = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		if Input.is_physical_key_pressed(KEY_A): v.x -= 1
		if Input.is_physical_key_pressed(KEY_D): v.x += 1
		if Input.is_physical_key_pressed(KEY_W): v.y -= 1
		if Input.is_physical_key_pressed(KEY_S): v.y += 1
	if v != Vector2.ZERO:
		target = null
	elif target != null:
		var d: Vector2 = target - player.position
		if d.length() < 2.0:
			target = null
		else:
			v = d
	if v.length() > 0.0:
		v = v.normalized()
		player.position += v * SPEED * delta
		player.position.y = clamp(player.position.y, WALK_MIN_Y, WALK_MAX_Y)
		player.set_motion(_dir_of(v), true)
	else:
		player.set_motion(player.dir, false)

func _dir_of(v: Vector2) -> String:
	if abs(v.x) >= abs(v.y) * 0.8:
		return "east" if v.x > 0 else "west"
	return "south" if v.y > 0 else "north"

func _update_npcs(delta: float) -> void:
	for n in npcs:
		if not n.visible:
			continue
		var w: float = n.get_meta("wait")
		if w > 0:
			n.set_meta("wait", w - delta)
			n.set_motion(n.dir, false)
			if w - delta <= 0:
				# pick a new point to walk to, near the player
				n.set_meta("target", Vector2(player.position.x + randf_range(-300, 300), randf_range(WALK_MIN_Y, WALK_MAX_Y)))
				if randf() < 0.3:
					n.say(NPC_LINES.pick_random())
			continue
		var t: Vector2 = n.get_meta("target")
		var d := t - n.position
		if d.length() < 2.0:
			n.set_meta("wait", randf_range(1.5, 5.0))
			n.set_motion("south" if randf() < 0.6 else n.dir, false)
			continue
		var v := d.normalized()
		n.position += v * SPEED * 0.6 * delta
		n.set_motion(_dir_of(v), true)

func _unhandled_input(e: InputEvent) -> void:
	if brawling:
		return
	var pressed: bool = (e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT) or (e is InputEventScreenTouch and e.pressed)
	if pressed:
		var p := get_global_mouse_position()
		target = Vector2(p.x, clamp(p.y, WALK_MIN_Y, WALK_MAX_Y))

# ---------- actions called from the HUD ----------

func player_say(text: String) -> void:
	text = text.strip_edges()
	if text == "":
		return
	player.say(text)
	# an NPC close by may answer
	var near := _nearest_npc(120.0)
	if near and randf() < 0.7:
		await get_tree().create_timer(1.2).timeout
		near.say(["จริงดิ", "555", "เห็นด้วย!", "อะไรนะ?", "ใช่ๆ", "ว้าว"].pick_random())

func player_emote(kind: String) -> void:
	player.show_fx(kind)

func _nearest_npc(max_d: float) -> Avatar:
	var best: Avatar = null
	var bd := max_d
	for n in npcs:
		var d := n.position.distance_to(player.position)
		if n.visible and d < bd:
			bd = d
			best = n
	return best

func start_brawl() -> void:
	if brawling:
		return
	var foe := _nearest_npc(60.0)
	if foe == null:
		player.say("ไม่มีใครอยู่ใกล้ๆ เลย")
		return
	brawling = true
	target = null
	foe.say("มาดิ!", 1.0)
	await get_tree().create_timer(0.6).timeout
	var mid := (player.position + foe.position) / 2.0
	player.visible = false
	foe.visible = false
	var cloud := AnimatedSprite2D.new()
	var frames := SpriteFrames.new()
	var sheet := Catalog.tex("res://assets/sprites/fx/fx_brawl_cloud_loop.png")
	frames.set_animation_speed("default", 12)
	for i in 8:
		var at := AtlasTexture.new()
		at.atlas = sheet
		at.region = Rect2(i * 96, 0, 96, 64)
		frames.add_frame("default", at)
	cloud.sprite_frames = frames
	cloud.position = mid + Vector2(0, -28)
	world.add_child(cloud)
	cloud.play()
	await get_tree().create_timer(2.4).timeout
	cloud.queue_free()
	player.visible = true
	foe.visible = true
	player.position = mid + Vector2(-22, 0)
	foe.position = mid + Vector2(22, 0)
	player.set_motion("east", false)
	foe.set_motion("west", false)
	var hurt := ["bump", "nosebleed"]
	var win := randf() < 0.5
	(foe if win else player).show_fx(hurt.pick_random(), 3.5)
	(player if win else foe).show_fx("angry", 3.5)
	(player if win else foe).say("ชนะแล้ว!")
	foe.set_meta("wait", 4.0)
	brawling = false

# ---------- save / outfit ----------

func _load_save() -> Dictionary:
	var c := ConfigFile.new()
	var sex := "male"
	var outfit := Catalog.default_outfit("male")
	var nm := "ผู้เล่น"
	var tint := Color.WHITE
	if c.load("user://save.cfg") == OK:
		sex = c.get_value("player", "sex", sex)
		outfit = c.get_value("player", "outfit", Catalog.default_outfit(sex))
		nm = c.get_value("player", "name", nm)
		tint = c.get_value("player", "tint", tint)
	return {"sex": sex, "outfit": outfit, "name": nm, "tint": tint}

func save_player() -> void:
	var c := ConfigFile.new()
	c.set_value("player", "sex", player.sex)
	c.set_value("player", "outfit", player.outfit)
	c.set_value("player", "name", player.display_name)
	c.set_value("player", "tint", player.hair_tint)
	c.save("user://save.cfg")


## Portrait phone -> 360x640 base, landscape -> 640x360 base (integer scaled)
func _on_window_resized() -> void:
	var w := get_window()
	var portrait := w.size.y > w.size.x
	w.content_scale_size = Vector2i(360, 640) if portrait else Vector2i(640, 360)
	# portrait: draw the world 2x so the street fills the tall screen (pixels stay square)
	cam.zoom = Vector2(2, 2) if portrait else Vector2(1, 1)
