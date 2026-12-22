extends Node
## lumps: a fight leaves a lump on both heads that stays; fighting in jail is allowed but makes the stay
## worse (trash counts for less, bail dearer); the clinic doctor takes the lumps away for 500-1000
var main
var fails := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 20000
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/bump_%s.png" % n)
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c: fails += 1
func _fight() -> Avatar:
	var foe: Avatar = main.npcs[0]
	foe.visible = true
	main.player.position = foe.position + Vector2(-30, 0)
	main.start_brawl(foe)
	while main.brawling:
		await get_tree().create_timer(0.2).timeout
	await get_tree().create_timer(4.2).timeout     # the angry / hurt faces wear off
	return foe
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	await get_tree().create_timer(0.8).timeout
	var foe := await _fight()
	ok(Game.bumps == 1 and main.player.lump and foe.lump, "after a fight: both heads have a lump")
	main.player.set_motion("south", false)
	await _shot("lump")
	Game.simulate(600)
	await get_tree().create_timer(0.3).timeout
	ok(Game.bumps == 1 and main.player.lump, "ten game hours later: still there")
	# jail, then a fight inside
	Game.aggression = 95.0
	await _fight()
	ok(Game.is_jailed(), "too aggressive: jailed")
	await get_tree().create_timer(2.0).timeout
	var step0: float = Game.trash_step()
	var bail0: int = Game.bail_cost()
	var cell: Avatar = main.npcs[0] if main.npcs.size() > 0 else null
	ok(main.zone == "jail" and cell != null, "in the cage with a cellmate")
	await _fight()
	ok(Game.is_jailed() and Game.jail_fights == 1 and main.zone == "jail", "fight in jail: allowed, still in jail")
	ok(Game.trash_step() < step0 and Game.bail_cost() == bail0 * 2, "trash counts less (%.1f < %.1f), bail %d -> %d" % [Game.trash_step(), step0, bail0, Game.bail_cost()])
	ok(main.hud._bail_btn.text.contains("10,000"), "bail button shows 10,000")
	await _shot("jail")
	Game.pay_bail()
	await get_tree().create_timer(0.3).timeout
	ok(not Game.is_jailed() and Game.jail_fights == 0, "bail paid: out, fights reset")
	# the doctor at the hospital
	main.travel("hospital")
	await get_tree().create_timer(1.2).timeout
	main.player.position.x = 136
	main.target = null
	await get_tree().create_timer(0.6).timeout
	ok(main.spot.size() > 1 and main.spot[1] == "doctor", "standing at the hospital door")
	var n := Game.bumps
	var cost := Game.treat_cost()
	ok(cost == mini(1000, 500 + 100 * (n - 1)), "treatment for %d lumps: %d" % [n, cost])
	main.hud.use_spot()
	await get_tree().create_timer(0.5).timeout
	await _shot("doctor")
	var c0 := Game.coins
	Game.treat()
	await get_tree().create_timer(0.4).timeout
	ok(Game.bumps == 0 and Game.coins == c0 - cost and not main.player.lump, "treated: lumps gone, paid %d" % cost)
	main.hud.refresh_sheet()
	await get_tree().create_timer(0.3).timeout
	await _shot("doctor_done")
	print("BUMPCHECK ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
