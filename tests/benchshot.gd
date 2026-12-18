extends Node
var main
var fails := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var sc: Vector2 = Vector2(img.get_size()) / get_viewport().get_visible_rect().size
	var at: Vector2 = (get_viewport().get_canvas_transform() * main.player.global_position) * sc
	img.get_region(Rect2i(int(at.x) - 120, int(at.y) - 130, 240, 170)).save_png("user://shots/bench_%s.png" % n)
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c: fails += 1
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	for z in [["park", 590], ["plaza", 70], ["plaza", 238], ["plaza", 455], ["plaza", 756]]:
		main.travel(z[0])
		await get_tree().create_timer(1.2).timeout
		if main.player.has_meta("stand_at"): main.player.remove_meta("stand_at")
		main.player.position = Vector2(z[1], 260)
		main.target = null
		main.player.set_motion("west", false)
		await get_tree().create_timer(0.4).timeout
		ok(main.spot.size() > 1 and main.spot[1] == "bench", "%s %d: at the bench" % z)
		main.hud._bench()
		await get_tree().create_timer(1.3).timeout
		ok(main.player.action == "sit" and main.player.position.y < 222, "seated on the seat")
		await _shot("%s_%d" % z)
	# getting up: walk and you are back on the pavement
	main.hud.joystick.vector = Vector2(1, 0)
	await get_tree().create_timer(0.3).timeout
	main.hud.joystick.vector = Vector2.ZERO
	ok(main.player.action == "" and main.player.position.y >= 222, "walk: stands up back on the pavement (y %d)" % main.player.position.y)
	print("BENCH %s" % ("PASS" if fails == 0 else "FAIL %d" % fails))
	get_tree().quit()
