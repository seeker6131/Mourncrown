extends Node
## two devices, same zone, same clock: the same NPCs (names, looks) in the same places, saying the same things
var main
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _snap() -> Array:
	var out := []
	for n in main.npcs:
		out.append([n.display_name, n.sex, JSON.stringify(n.outfit), n.position.round()])
	return out
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	var bad := 0
	for z in ["downtown", "plaza", "park", "farm", "jail"]:
		await main.travel(z)
		await get_tree().create_timer(0.3).timeout
		# what a second device joining now would compute
		var t := Net.now()
		var names := {}
		for n in main.npcs:
			var st: Array = main._npc_sched(n, t)
			if n.position.distance_to(st[0]) > 3.0:
				print("OFF PLAN ", z, " ", n.display_name, " ", n.position, " vs ", st[0])
				bad += 1
			if names.has(n.display_name):
				print("TWICE ", z, " ", n.display_name)
				bad += 1
			names[n.display_name] = true
			if n.position.x < 0 or n.position.x > main.world_w or n.position.y < main.WALK_MIN_Y - 1 or n.position.y > main.walk_max + 1:
				print("OUTSIDE ", z, " ", n.position)
				bad += 1
		var a := _snap()
		# rebuild the zone (another device, same moment): the same crowd
		main._build_zone(z)
		await get_tree().process_frame
		var b := _snap()
		for i in a.size():
			if a[i][0] != b[i][0] or a[i][2] != b[i][2] or (a[i][3] as Vector2).distance_to(b[i][3]) > 4.0:
				print("DIFFERENT ", z, " ", a[i], " vs ", b[i])
				bad += 1
		print(z, " npcs ", a.size(), " ", a.map(func(x): return x[0]))
	# a held NPC stops, then walks back to where everyone else sees it
	await main.travel("downtown")
	await get_tree().create_timer(0.3).timeout
	var n: Avatar = main.npcs[0]
	main.npc_go(n, Vector2(30, 260), 1.0)
	await get_tree().create_timer(6.0).timeout
	var st2: Array = main._npc_sched(n, Net.now())
	print("back on plan: ", n.position.distance_to(st2[0]) < 3.0)
	if n.position.distance_to(st2[0]) >= 3.0:
		bad += 1
	# events from another player
	main._on_npc_event(1, "say", {"text": "สวัสดีจากอีกเครื่อง"})
	main._on_npc_event(99, "say", {"text": "x"})
	main._on_peer_brawl("nobody", "npc:1", true)
	print("NPCSYNC ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
