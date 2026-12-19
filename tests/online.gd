extends Node
## two real game clients against a local server (CITYLIFE_SERVER=http://localhost:8799, CITYLIFE_ROLE=a|b):
## both sign in as guests, meet in the plaza, chat, and A punches B; each side saves screenshots
var main
var role := OS.get_environment("CITYLIFE_ROLE")

func _ready() -> void:
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	DirAccess.make_dir_recursive_absolute("user://online")
	get_viewport().get_texture().get_image().save_png("user://online/%s_%s.png" % [role, n])
	print(role, " shot ", n)

func _run() -> void:
	await wait(0.5)
	print(role, " enabled=", Net.enabled)
	await Net.guest_login()
	var err: String = await Net.choose_name(("Ploy" if role == "a" else "Beam") + str(randi() % 900 + 100))
	print(role, " name ", Net.account_name, " err=", err, " ready=", Net.ready_to_play)
	Game.onboarded = true
	main.reload_from_game()
	main.start_screen.enter()
	await wait(0.5)
	main.travel("plaza")
	await wait(1.0)
	main.player.position.x = 300.0 if role == "a" else 345.0
	main.player.position.y = 262.0
	var t := 0.0
	while main.peers.is_empty() and t < 20.0:
		await wait(0.25)
		t += 0.25
	print(role, " peers=", main.peers.size(), " my_id=", Net.my_id)
	if main.peers.is_empty():
		get_tree().quit(1)
		return
	await wait(1.0)
	main.player_say("สวัสดี จาก " + role)
	await wait(1.5)
	await shot("1_meet")
	if role == "a":
		await wait(1.0)
		main.brawl_with(main.peers.values()[0])
		await wait(1.6)
		await shot("2_fight")
		await wait(3.0)
		await shot("3_after")
	else:
		t = 0.0
		while not main.brawling and t < 20.0:
			await wait(0.1)
			t += 0.1
		print(role, " got pulled into the fight: ", main.brawling)
		await wait(1.2)
		await shot("2_fight")
		await wait(3.0)
		await shot("3_after")
	# walking: B goes to x=480, A must see B arrive there (steps come in the zone's batched 'mvs' message)
	if role == "b":
		main.player.position.x = 480.0
		await wait(3.0)
	else:
		var seen := 0.0
		t = 0.0
		while t < 6.0:
			await wait(0.25)
			t += 0.25
			for v in main._peer_target.values():
				seen = v.x
			if absf(seen - 480.0) < 2.0:
				break
		print(role, " sees the other player at x=", seen, " ", "MOVE PASS" if absf(seen - 480.0) < 2.0 else "MOVE FAIL")
	await wait(1.0)
	get_tree().quit()
