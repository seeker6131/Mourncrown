extends Node
## the start screen window: a long note (the whitelist message) wraps inside the frame, in every shape
var main
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/%s.png" % [d, n])
func _run() -> void:
	await wait(0.6)
	var ss = main.start_screen
	ss._status = "ช่วง CBT เปิดให้เฉพาะผู้มีสิทธิ์ (Whitelist) เท่านั้น\nรหัสผู้เล่นของคุณ: #22  แจ้งทีมงานเพื่อขอสิทธิ์\nถ้าได้รับเชิญด้วยอีเมล กดเข้าสู่ระบบด้วย Google"
	for shape in [Vector2i(1280, 720), Vector2i(720, 1280), Vector2i(808, 304)]:
		get_window().size = shape
		await wait(0.6)
		ss.build()
		await wait(0.4)
		_shot("start_%dx%d" % [shape.x, shape.y])
	print("STARTCHECK DONE")
	get_tree().quit()
func _ready() -> void:
	Game.reset_game()
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
