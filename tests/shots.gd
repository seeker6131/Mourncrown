extends Node
## Plays the game automatically and saves screenshots to user://shots/ (for automated checks)

var main

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(OS.get_user_data_dir() + "/shots")
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.save_png(OS.get_user_data_dir() + "/shots/" + n + ".png")
	print("shot ", n, " ", img.get_size())

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func _run() -> void:
	await wait(1.0)
	await shot("01_start")
	Input.action_press("ui_right")
	await wait(0.45)
	await shot("02_walk")
	Input.action_release("ui_right")
	main.player_say("สวัสดีทุกคน มาแต่งตัวกัน!")
	main.player_emote("angry")
	await wait(0.4)
	await shot("03_chat_emote")
	main.hud._open_wardrobe()
	main.hud._cycle("top", 3)
	main.hud._cycle("hair", 2)
	await wait(0.3)
	await shot("04_wardrobe")
	main.hud._open_wardrobe()
	main.hud._open_map()
	await wait(0.3)
	await shot("05_map_city")
	main.hud._map_mode = "country"
	main.hud._show_map()
	await wait(0.3)
	await shot("06_map_country")
	main.hud._open_map()
	var foe = main.npcs[0]
	foe.position = main.player.position + Vector2(30, 0)
	foe.set_meta("wait", 99.0)
	main.start_brawl()
	await wait(1.4)
	await shot("07_brawl")
	await wait(2.0)
	await shot("08_after_brawl")
	get_window().size = Vector2i(720, 1280)
	await wait(0.6)
	await shot("09_portrait")
	get_tree().quit()
