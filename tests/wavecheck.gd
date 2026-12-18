extends Node
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	main.travel("fishing")
	main.player.position.x = 320
	await get_tree().create_timer(3.0).timeout
	DirAccess.make_dir_recursive_absolute("user://wv")
	for i in 40:
		await get_tree().create_timer(0.1).timeout
		get_viewport().get_texture().get_image().save_png("user://wv/f%02d.png" % i)
	get_tree().quit()
