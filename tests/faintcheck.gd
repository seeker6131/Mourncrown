extends Node
## close-up of the fainted pose (a man and a woman lying on the street)
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	main.player.position = Vector2(300, 270)
	var n: Avatar = main.npcs[0]
	n.set_meta("hold", 1e12)
	n.position = Vector2(370, 270)
	main.player.fainted = true
	n.fainted = true
	main.cam.zoom = Vector2(3, 3)
	await get_tree().create_timer(1.0).timeout
	main.cam.position = Vector2(335, 250)
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://faint.png")
	print("sexes ", main.player.sex, " ", n.sex)
	get_tree().quit()
