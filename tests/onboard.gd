extends Node
## New player: the immigration checkpoint (dress, colours, name, starter), the exit arrows, then
## fainting from hunger and the ambulance. Screenshots go to user://shots/.

var main
var hud

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(OS.get_user_data_dir() + "/shots")
	Game.reset_game()
	seed(5)
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	hud = main.hud
	_run()

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png(OS.get_user_data_dir() + "/shots/" + n + ".png")
	print("shot ", n, " ", img.get_size())

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _ob() -> Node:
	for c in main.get_children():
		if c.get_script() and str(c.get_script().resource_path).ends_with("onboarding.gd"):
			return c
	return null

func _run() -> void:
	await wait(1.0)
	main.start_screen.enter()
	await wait(0.6)
	print("zone ", main.zone, " coins ", Game.coins, " onboarded ", Game.onboarded)
	await shot("50_checkpoint")
	var ob := _ob()
	# pick: female, second hair, pink hair, sundress, blue top colour, name
	main.player.sex = "female"
	main.player.outfit = Catalog.default_outfit("female")
	ob._set_piece("hair", "hair_long_black")
	main.player.hair_tint = Catalog.HAIR_TINTS[1]
	ob._set_piece("top", "top_sundress_yellow")
	main.player.top_tint = Catalog.TOP_TINTS[2]
	main.player.refresh()
	ob._build()
	await wait(0.2)
	# real taps on the tiles: hair colour tab, then the 4th colour; top tab, then the 2nd top (each rebuilds a step later)
	var fails := 0
	for round in 2:
		ob._tabs.get_child(1).pressed.emit()
		await wait(0.1)
		ob._grid.get_child(3 + round).pressed.emit()
		await wait(0.1)
		if main.player.hair_tint != Catalog.HAIR_TINTS[3 + round]: fails += 1
		ob._tabs.get_child(2).pressed.emit()
		await wait(0.1)
		var want: String = Catalog.STARTER.female.top[1 + round]
		ob._grid.get_child(1 + round).pressed.emit()
		await wait(0.1)
		if main.player.outfit.top != want: fails += 1
		if ob._model.outfit.top != want or ob._model.hair_tint != main.player.hair_tint: fails += 1
	print("TILE TAPS ", "PASS" if fails == 0 else "FAIL %d" % fails)
	await shot("50b_checkpoint_tint")
	get_window().size = Vector2i(720, 1280)
	await wait(0.4)
	await shot("50c_checkpoint_portrait")
	get_window().size = Vector2i(1280, 720)
	await wait(0.4)
	ob._name_edit.text = "x"
	ob._confirm_look()
	await wait(0.2)
	await shot("51_checkpoint_bad_name")
	ob._name_edit.text = "น้องทดสอบ"
	ob._confirm_look()
	await wait(0.3)
	await shot("52_checkpoint_starter")
	ob._take("rod")
	await wait(0.5)
	print("after starter: rod ", Game.count("rod"), " bait ", Game.count("bait"), " coins ", Game.coins, " guide ", main.guide)
	main.player.position.x = 560
	await wait(0.6)
	await shot("53_exit_arrow")
	main.travel("downtown")
	await wait(1.0)
	main.player.position.x = 60
	await wait(0.5)
	await shot("54_arrow_left")
	# hunger runs out
	Game.hunger = 0.5
	Game.simulate(10)
	await wait(0.5)
	print("fainted ", Game.fainted, " left ", Game.faint_left)
	await shot("55_fainted")
	Game.coins = 1000
	main.call_ambulance()
	await wait(1.4)
	await shot("56_ambulance")
	await wait(2.0)
	print("after ambulance fainted ", Game.fainted, " hunger ", Game.hunger, " coins ", Game.coins)
	# faint again and wait it out
	Game.hunger = 0.0
	Game.faint()
	Game.faint_left = 0.5
	await wait(1.0)
	print("woke alone fainted ", Game.fainted, " hunger ", Game.hunger)
	await shot("57_woke")
	get_tree().quit()
