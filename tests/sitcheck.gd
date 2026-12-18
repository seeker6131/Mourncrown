extends Node
## sitting on a bench: the generated side-on sit-down plays and holds the seated frame, for every outfit piece;
## waving works with the starter outfit; the hospital has its sign and the taxi button its own icon
var main
var fails := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 20000
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/sit_%s.png" % n)
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c: fails += 1
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	var p: Avatar = main.player
	var missing := []
	for sx in ["male", "female"]:
		for f in DirAccess.get_files_at(Catalog.SPRITES + "outfit"):
			if f.ends_with("_idle_south.png") and Catalog.tex(Catalog.SPRITES + "outfit/" + f.replace("_idle_south", "_sit_west")) == null:
				missing.append(f)
	ok(missing.is_empty(), "every piece has sit frames (%s)" % [missing])
	ok(p.has_pose("wave"), "starter outfit can wave")
	p.play_action("wave", 1.4)
	await get_tree().create_timer(0.5).timeout
	ok(p.action == "wave", "waving")
	await _shot("wave")
	await get_tree().create_timer(1.2).timeout
	p.set_motion("south", false)
	p.play_action("sit")
	ok(p.dir == "west" and p.action == "sit" and p.has_pose("sit", "west"), "sitting, side-on")
	await get_tree().create_timer(1.4).timeout
	ok(p._sprites["base"].frame == 6, "holds the seated frame")
	await _shot("sit")
	p.set_motion("east", false)
	p.play_action("sit")
	await get_tree().create_timer(1.4).timeout
	ok(p.dir == "east" and p.action == "sit" and p._sprites["base"].flip_h, "facing right: sits facing right")
	await _shot("sit_east")
	ok(main.hud.has_method("call_taxi"), "taxi button")
	main.travel("hospital")
	await get_tree().create_timer(1.5).timeout
	ok(main.SIGNS.get("doctor", "") == "hospital", "hospital sign")
	await _shot("hospital")
	print("SITCHECK %s" % ("PASS" if fails == 0 else "FAIL %d" % fails))
	get_tree().quit()
