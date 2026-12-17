extends Node
## two-finger pinch changes the camera zoom freely, within limits
var main
func _ready() -> void:
	Game.reset_game()
	Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()
func _t(i: int, p: Vector2, down: bool) -> void:
	var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = down
	Input.parse_input_event(e)
func _d(i: int, p: Vector2) -> void:
	var e := InputEventScreenDrag.new(); e.index = i; e.position = p
	Input.parse_input_event(e)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.3).timeout
	print("zoom0=", main.cam.zoom.x)
	_t(0, Vector2(300, 200), true); _t(1, Vector2(340, 200), true)
	await get_tree().process_frame
	_d(1, Vector2(400, 200)); _d(0, Vector2(240, 200))
	await get_tree().process_frame
	print("spread=", snapped(main.cam.zoom.x, 0.01), " pinching=", main.pinching, " stick=", main.hud.joystick.held())
	_d(1, Vector2(305, 200)); _d(0, Vector2(300, 200))
	await get_tree().process_frame
	print("pinch_in=", snapped(main.cam.zoom.x, 0.01), " min=", snapped(main._zoom_min(), 0.01))
	_t(0, Vector2(300, 200), false); _t(1, Vector2(305, 200), false)
	await get_tree().process_frame
	print("released pinching=", main.pinching)
	get_tree().quit()
