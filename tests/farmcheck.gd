extends Node
## farm: help popup on arrival, tap an empty plot with no seeds -> clear popup, with seeds -> plant, water, harvest
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/farm_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	for k in Game.CROPS:
		while Game.count("seed_" + k) > 0:
			Game.use_item("seed_" + k)
	main.travel("farm")
	await get_tree().create_timer(1.2).timeout
	var hud = main.hud
	print("help popup: ", hud.sheet.visible, " ", hud._sheet_title.text, "  world_w ", main.world_w)
	await _shot("help")
	hud.close_panels()
	await _shot("field")
	hud.farm_tap(0)
	await get_tree().create_timer(0.2).timeout
	print("no seeds popup: ", hud.sheet.visible, " ", hud._sheet_title.text)
	await _shot("noseed")
	hud.close_panels()
	Game.buy_item("seed_spinach", 2)
	hud.farm_tap(0)
	print("planted: ", Game.plots[0].crop)
	Game.plots[0].water = 20.0
	hud.farm_tap(0)
	print("watered: ", Game.plots[0].water)
	Game.plots[0].growth = 100.0
	var before := Game.count("crop_spinach")
	hud.farm_tap(0)
	print("harvested: ", Game.count("crop_spinach") - before, " plot now '", Game.plots[0].crop, "'")
	main.player.position.x = 470
	await get_tree().create_timer(0.4).timeout
	print("at x470 spot ", main.spot)
	main.player.position.x = 592
	await get_tree().create_timer(0.4).timeout
	print("at x592 spot ", main.spot)
	await _shot("shop")
	get_tree().quit()
