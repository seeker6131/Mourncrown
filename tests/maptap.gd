extends Node
## a finger tap on a map card that moves a few pixels (what an iPhone tap does) still travels,
## in portrait (the card list scrolls) and landscape; with the old setting (deadzone 0) it would not
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _ev(p: Vector2, down: bool) -> void:
	var e := InputEventScreenTouch.new(); e.index = 0; e.pressed = down
	e.position = get_viewport().get_final_transform() * p
	Input.parse_input_event(e)
func _mv(p: Vector2) -> void:
	var e := InputEventScreenDrag.new(); e.index = 0
	e.position = get_viewport().get_final_transform() * p
	Input.parse_input_event(e)
func _scroll() -> ScrollContainer:
	return main.hud.map_panel.find_children("*", "ScrollContainer", true, false)[0]
func _card(z: String) -> Button:
	var names := ["plaza", "downtown", "park", "fishing", "farm", "suburb", "vip", "immigration"]
	var grid: GridContainer = _scroll().get_child(0)
	return grid.get_child(names.find(z))
func _try(z: String, wiggle: Vector2, deadzone: int) -> String:
	main.hud._open_map()
	await wait(0.3)
	_scroll().scroll_deadzone = deadzone
	var c: Vector2 = _card(z).get_global_rect().get_center()
	_ev(c, true); await wait(0.05)
	_mv(c + wiggle * 0.5); await wait(0.03)
	_mv(c + wiggle); await wait(0.05)
	_ev(c + wiggle, false)
	await wait(1.2)
	var got: String = main.zone
	main.hud.close_panels()
	return got
func _run() -> void:
	await wait(0.5)
	main.start_screen.enter()
	await wait(0.5)
	for shape in [Vector2i(720, 1280), Vector2i(1280, 720)]:
		get_window().size = shape
		await wait(0.5)
		print(shape, " portrait=", main.is_portrait())
		print("  tap + 6px wiggle, deadzone 14 -> ", await _try("park", Vector2(2, 6), 14))
		print("  tap + 6px wiggle, deadzone 14 -> ", await _try("fishing", Vector2(-3, -5), 14))
		print("  tap + 6px wiggle, old deadzone 0 -> ", await _try("farm", Vector2(2, 6), 0), "  (was: ", "fishing", ")")
		print("  clean tap -> ", await _try("plaza", Vector2.ZERO, 14))
	get_tree().quit()
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
