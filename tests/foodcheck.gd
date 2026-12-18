extends Node
## buy food at the plaza shops, see it in the bag, eat it
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000; Game.hunger = 30.0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.4).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/food_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	main.travel("plaza")
	await get_tree().create_timer(1.5).timeout
	main.player.position.x = 1170
	await get_tree().create_timer(0.5).timeout
	print("spot ", main.spot)
	main.hud.use_spot()
	await _shot("restaurant")
	main.hud.close_panels()
	main.player.position.x = 890
	await get_tree().create_timer(0.5).timeout
	print("spot ", main.spot)
	main.hud.use_spot()
	await _shot("bakery")
	Game.buy_item("food_bread", 2)
	Game.buy_item("food_steak", 1)
	Game.buy_item("food_candy", 1)
	main.hud.close_panels()
	main.hud.open_bag()
	await _shot("bag")
	var h0 := Game.hunger
	Game.eat("food_bread")
	print("bread ", h0, " -> ", Game.hunger)
	Game.eat("food_steak")
	print("steak -> ", Game.hunger, " coins ", Game.coins, " bread left ", Game.count("food_bread"))
	await _shot("ate")
	get_tree().quit()
