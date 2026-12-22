extends Node
## a fight plays the three hit sounds mixed (punch / punch2 / punch3), placed left and right of the cloud
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	var n: Avatar = main.npcs[0]
	n.set_meta("hold", 1e12)
	n.position = main.player.position + Vector2(30, 0)
	Sfx.played.clear()
	main.start_brawl(n)
	await get_tree().create_timer(3.6).timeout
	print("hits played: ", Sfx.played, " brawling after: ", main.brawling, " player visible: ", main.player.visible)
	var left := 0
	for c in main.world.get_children():
		if c is AudioStreamPlayer2D:
			left += 1
	print("2D sound players left over: ", left)
	Sfx.play("coin"); Sfx.play("jump")
	print("coin+jump: ", Sfx.played.get("coin", 0), " ", Sfx.played.get("jump", 0))
	get_tree().quit()
