extends Node
## Stress test: 100 people standing in one spot, all chatting. Saves screenshots and frame timings to user://shots/

const LINES := ["หวัดดีทุกคน", "ใครไปตกปลาบ้าง", "ชุดสวยมาก!", "555", "ขายผักจ้า ราคาถูก", "มาเป็นเพื่อนกันนะ", "เจอกันที่สวน", "วันนี้อากาศดีจัง", "ใครมีบัตร VIP บ้าง", "ฮ่าๆ", "โอเค", "หิวข้าวแล้ว", "ไปฟาร์มกัน ใครไปบ้าง ชวนกันไปเยอะๆ", "ว้าว"]
var main
var crowd: Array = []
var frames := []

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(OS.get_user_data_dir() + "/shots")
	Game.reset_game()
	seed(7)
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await get_tree().process_frame
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	var styles: Array = Catalog.bubbles.keys()
	for i in 100:
		var n := Avatar.new()
		main.world.add_child(n)
		var sx: String = ["male", "female"].pick_random()
		var o: Dictionary = Catalog.random_outfit(sx)
		if randf() < 0.5:
			o["bubble"] = styles.pick_random()
		n.setup(sx, o, "ผู้เล่น%d" % (i + 1))
		n.position = Vector2(randf_range(40, 600), randf_range(main.WALK_MIN_Y, main.walk_max))
		n.set_meta("i", main.npcs.size())
		n.set_meta("phase", randf() * main.NPC_LEG)
		n.set_meta("ax", n.position.x)
		n.set_meta("r", 200.0)
		main.npcs.append(n)
		crowd.append(n)
	# everyone talks every 2-5 s for 12 s
	var t := 0.0
	var next := {}
	for n in crowd:
		next[n] = randf_range(0.0, 3.0)
	while t < 12.0:
		var dt := get_process_delta_time()
		t += dt
		frames.append(dt)
		for n in crowd:
			if t >= next[n]:
				n.say(LINES.pick_random())
				next[n] = t + randf_range(2.0, 5.0)
		if absf(t - 6.0) < dt:
			await _shot("40_crowd_100")
		await get_tree().process_frame
	frames.sort()
	var avg := 0.0
	for f in frames:
		avg += f
	avg /= frames.size()
	print("CROWD frames=%d avg_ms=%.1f p95_ms=%.1f max_ms=%.1f bubbles_now=%d" % [frames.size(), avg * 1000.0, frames[int(frames.size() * 0.95)] * 1000.0, frames[-1] * 1000.0, _count_bubbles()])
	get_tree().quit()

func _count_bubbles() -> int:
	var c := 0
	for n in crowd:
		if n._bubble and is_instance_valid(n._bubble) and n._bubble.visible:
			c += 1
	return c

func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(OS.get_user_data_dir() + "/shots/" + n + ".png")
	print("shot ", n)
