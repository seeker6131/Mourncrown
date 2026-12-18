extends Node
## many chat lines in a row: old lines leave the feed with no "not inside tree" errors (seen on iPhone)
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	for i in 12:
		main.hud.add_feed_line("ทดสอบ", "บรรทัดที่ %d" % i)
		await get_tree().process_frame
	await get_tree().create_timer(1.0).timeout
	print("FEEDCHECK lines now ", main.hud.chat_feed.get_child_count())
	get_tree().quit()
