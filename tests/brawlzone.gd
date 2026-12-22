extends Node
## a fight between others belongs to its zone: going somewhere else mid-fight (the hospital, say) leaves the
## dust cloud, the punches' sound and the ending behind, and nobody in the new zone is moved or hurt by it
var main
var fails := 0
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1
func _ready() -> void:
	get_tree().create_timer(60.0).timeout.connect(func(): print("BRAWLZONE TIMEOUT"); get_tree().quit(1))
	Game.reset_game(); Game.onboarded = true; Game.coins = 5000
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/brawlzone_%s.png" % n)
func _clouds() -> int:
	var c := 0
	for n in main.world.get_children():
		if n is AnimatedSprite2D and not n.is_queued_for_deletion():
			c += 1
	return c
func _hidden() -> int:
	var c := 0
	for n in main.npcs:
		if not n.visible:
			c += 1
	return c
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	main.travel("downtown")
	await get_tree().create_timer(1.0).timeout
	# two people of this zone fight (as when another player hits an NPC): the cloud is up
	var a: Avatar = main.npcs[0]
	var b: Avatar = main.npcs[1]
	for n in [a, b]:
		n.set_meta("hold", 1e12)
	a.position = main.player.position + Vector2(60, 0)
	b.position = main.player.position + Vector2(90, 0)
	main._brawl_show(a, b, true)
	await get_tree().create_timer(1.0).timeout
	ok(_clouds() == 1 and not a.visible and not b.visible, "others are fighting here: one dust cloud, both hidden in it")
	# off to the hospital in the middle of it (the punches heard during the fade out are still downtown)
	main.travel("hospital")
	while main.zone != "hospital":
		await get_tree().process_frame
	Sfx.played.clear()
	await get_tree().create_timer(0.45).timeout
	ok(main.zone == "hospital", "arrived at the hospital")
	ok(_clouds() == 0, "no dust cloud came along to the hospital")
	await _shot("arrived")
	var spots := []
	for n in main.npcs:
		spots.append(n.position)
	await get_tree().create_timer(2.6).timeout     # past the moment the fight would have ended
	ok(_clouds() == 0, "still no cloud when the old fight would have ended")
	var hits := 0
	for k in ["punch", "punch2", "punch3"]:
		hits += int(Sfx.played.get(k, 0))
	ok(hits == 0 or not Sfx.enabled, "no punches heard at the hospital (%d)" % hits)
	var moved := false
	for i in main.npcs.size():
		if i < spots.size() and main.npcs[i].position.distance_to(spots[i]) > 40.0 and main.npcs[i].lump:
			moved = true
	ok(not moved and _hidden() == 0, "nobody at the hospital was moved, hidden or given a lump by the old fight")
	ok(main.player.visible and not main.brawling, "the player is there and free to move")
	await _shot("later")
	# my own fight still plays out whole where it happens
	var foe: Avatar = main.npcs[0]
	foe.set_meta("hold", 1e12)
	main.player.position = foe.position + Vector2(-30, 0)
	main.start_brawl(foe)
	await get_tree().create_timer(1.2).timeout
	ok(_clouds() == 1, "a fight of my own: the cloud is up")
	ok(main.travel_block("downtown") == "-", "and nobody can leave in the middle of their own fight")
	while main.brawling:
		await get_tree().create_timer(0.2).timeout
	ok(_clouds() == 0 and main.player.visible and foe.visible, "my fight ended: cloud gone, both back")
	ok(main.player.lump and foe.lump, "both heads have a lump")
	# fainted, the ambulance wakes the player; off to the park while it drives away: it does not come along
	Game.faint()
	main.call_ambulance()
	while Game.fainted:
		await get_tree().create_timer(0.1).timeout
	ok(is_instance_valid(main._ambulance), "the ambulance woke the player and starts driving off")
	main.travel("park")
	while main.zone != "park":
		await get_tree().create_timer(0.05).timeout
	await get_tree().create_timer(0.1).timeout
	var cars := 0
	for n in main.get_children():
		if n is Sprite2D and n.texture and n.texture.resource_path.contains("ambulance") and not n.is_queued_for_deletion():
			cars += 1
	ok(cars == 0 and main._ambulance == null, "the ambulance did not come along to the park (%d)" % cars)
	await get_tree().create_timer(2.5).timeout     # when it would have finished driving off: nothing breaks
	ok(not Game.fainted and main._ambulance == null, "awake, no ambulance left over")
	print("BRAWLZONE ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
