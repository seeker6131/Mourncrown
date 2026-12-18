extends Node
## jail: the service button takes you to the park, pick up every piece of trash, back to the cage, free 10 s later
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/jail_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.5).timeout
	for i in 4:
		Game.record_brawl()
	print("jailed ", Game.is_jailed(), " aggro ", Game.aggression, " trash needed ", Game.trash_needed())
	main.travel("jail")
	await get_tree().create_timer(1.2).timeout
	print("zone ", main.zone, " service button ", main.hud._service_btn.visible, " bail ", main.hud._bail_btn.visible)
	await _shot("cage")
	main.travel("downtown")
	await get_tree().create_timer(1.0).timeout
	print("try to leave -> zone ", main.zone)
	main.hud._service_btn.pressed.emit()
	await get_tree().create_timer(1.2).timeout
	print("service: zone ", main.zone, " serving ", main.serving, " trash ", main._trash.size(), " tag ", main.player.tag)
	await _shot("park")
	main.travel("downtown")
	await get_tree().create_timer(1.0).timeout
	print("try to leave the park -> zone ", main.zone)
	while not main._trash.is_empty():
		main.player.position = main._trash[0].position
		await get_tree().create_timer(0.3).timeout
	await get_tree().create_timer(1.5).timeout
	print("after service: zone ", main.zone, " jailed ", Game.is_jailed(), " aggro ", Game.aggression, " waiting ", main.release_at > 0)
	await _shot("wait")
	await get_tree().create_timer(10.5).timeout
	await get_tree().create_timer(1.5).timeout
	print("10 s later: jailed ", Game.is_jailed(), " zone ", main.zone)
	var ok: bool = not Game.is_jailed() and main.zone == "downtown"
	print("JAILCHECK ", "PASS" if ok else "FAIL")
	get_tree().quit()
