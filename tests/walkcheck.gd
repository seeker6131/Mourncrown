extends Node
## walk frames advance while the player walks (fresh player, at the checkpoint)
var main
func _ready() -> void:
	Game.reset_game()
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	main.target = main.player.position + Vector2(200, 0)
	for i in 8:
		await get_tree().create_timer(0.1).timeout
		var b: Sprite2D = main.player._sprites["base"]
		print("walking=", main.player.walking, " anim_t=", snapped(main.player._anim_t, 0.01), " frame=", b.frame, "/", b.hframes, " tex=", b.texture.resource_path.get_file() if b.texture else "none", " pos=", main.player.position)
	get_tree().quit()
