extends Node
## the bottom-bar taxi: costs a fare, refuses when broke (and does not move you), the edge picker stays free
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [d, n])
func _card(z: String) -> Button:
	var sc: ScrollContainer = main.hud.map_panel.find_children("*", "ScrollContainer", true, false)[0]
	return sc.get_child(0).get_child(main.hud.ZONE_ORDER.find(z))
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.8)
	var ok := true
	Game.coins = 100
	main.hud.call_taxi()
	await wait(0.4)
	_shot("taxi_open")
	_card("park").pressed.emit()
	await wait(1.2)
	print("taxi to park: zone=", main.zone, " coins=", Game.coins)
	ok = ok and main.zone == "park" and Game.coins == 100 - Game.taxi_fare("park")
	Game.coins = 3
	main.hud.call_taxi()
	await wait(0.4)
	_card("fishing").pressed.emit()
	await wait(1.2)
	print("broke: zone=", main.zone, " coins=", Game.coins)
	ok = ok and main.zone == "park" and Game.coins == 3
	main.hud.close_panels()
	main.hud.open_zone_picker()
	await wait(0.4)
	_shot("taxi_free_picker")
	_card("farm").pressed.emit()
	await wait(1.2)
	print("edge picker: zone=", main.zone, " coins=", Game.coins)
	ok = ok and main.zone == "farm" and Game.coins == 3
	get_window().size = Vector2i(720, 1280)
	await wait(0.5)
	Game.coins = 1234
	main.hud.call_taxi()
	await wait(0.4)
	_shot("taxi_portrait")
	print("TAXICHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
