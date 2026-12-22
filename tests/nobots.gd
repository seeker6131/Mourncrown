extends Node
## no townsfolk anywhere (owner, 22 Dec: "เอาบอทออกจากเกมทั้งหมด ห้ามมีสักตัว"): every zone has only real players,
## no first step asks to greet one, and the friends window has no townsfolk tab
var main
var bad := 0

func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()

func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.3).timeout
	ok(not main.npcs_on, "the townsfolk are switched off in the game")
	var with_people := []
	for z in main.ZONES:
		main._build_zone(z)
		await get_tree().process_frame
		var others := 0
		for c in main.world.get_children():
			if c is Avatar and c != main.player and not main.peers.values().has(c):
				others += 1
		if not main.npcs.is_empty() or others > 0:
			with_people.append("%s %d/%d" % [z, main.npcs.size(), others])
	ok(with_people.is_empty(), "%d zones, none with a character run by the game %s" % [main.ZONES.size(), with_people])
	ok(not Game.GUIDE.any(func(g): return g.id == "talk"), "no first step asks to greet the townsfolk")
	main._build_zone("plaza")
	await get_tree().process_frame
	main.hud.social_win.open("friends")
	await get_tree().create_timer(0.3).timeout
	var tabs := []
	for b in main.hud.social_win.find_children("*", "Button", true, false):
		tabs.append(b.text)
	ok(not tabs.has("ชาวเมือง") and tabs.has("แฟชั่น"), "the friends window has no townsfolk tab %s" % [tabs])
	main.hud.close_panels()
	print("NOBOTS PASS" if bad == 0 else "NOBOTS FAIL %d" % bad)
	get_tree().quit()
