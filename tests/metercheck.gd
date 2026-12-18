extends Node
## the fullness and aggression meters at the top of the screen follow the values, in both orientations
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [d, n])
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.8)
	var ok := true
	Game.hunger = 80.0
	Game.aggression = 35.0
	Game.coins = 123456
	main.hud.refresh_money()
	await wait(0.7)
	_shot("meter_land")
	var h: Array = main.hud._top_meters.hunger
	var a: Array = main.hud._top_meters.aggro
	print("hunger fill ", h[0].size.x, " text ", h[1].text, " | aggro fill ", a[0].size.x, " text ", a[1].text)
	ok = ok and absi(int(h[1].text) - 80) <= 2 and absi(int(a[1].text) - 35) <= 2 and h[0].size.x > a[0].size.x
	Game.hunger = 10.0
	Game.aggression = 90.0
	await wait(0.7)
	print("low: hunger ", h[1].text, " aggro ", a[1].text)
	ok = ok and h[1].text == "10" and a[1].text == "90"
	get_window().size = Vector2i(720, 1280)
	await wait(0.6)
	_shot("meter_portrait")
	get_window().size = Vector2i(808, 304)
	await wait(0.6)
	_shot("meter_small")
	print("METERCHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
