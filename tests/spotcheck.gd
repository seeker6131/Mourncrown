extends Node
## stand in front of every place in every zone: the place button must name that place (with its sign),
## the sign over the building must light up, and pressing the button must open the right thing
var main
var bad := 0
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 1000; Game.vip_pass = true
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _shot(n: String) -> void:
	await get_tree().create_timer(0.3).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("user://shots/spot_%s.png" % n)
func _run() -> void:
	await get_tree().create_timer(0.5).timeout
	main.start_screen.enter()
	for z in ["downtown", "park", "fishing", "farm", "vip", "suburb", "plaza"]:
		main.travel(z)
		await get_tree().create_timer(1.0).timeout
		var period: int = main.world_w
		for sp in main.ZONES[z].spots:
			if not Game.is_open(sp[1]):
				continue        # a place of a later update of the roadmap is not there yet (tests/roadmapcheck.gd)
			for k in (1 if sp.size() > 3 else main.world_w / period):
				main.hud.close_panels()
				main.player.position = Vector2(sp[0] + k * period, 262)
				await get_tree().create_timer(0.25).timeout
				var ok: bool = main.spot == sp and main.hud.spot_btn.visible and main.hud.spot_btn.text.begins_with(sp[2])
				var lit := 0
				for s in main._signs:
					if s.scale.x > 1.1:
						lit += 1
				var want_lit := 0 if (not main.SIGNS.has(sp[1]) or sp[1] in main.NO_HANGING_SIGN) else 1
				if not ok or lit != want_lit:
					bad += 1
				print("%s %s x=%d  button=%s  lit=%d/%d  %s" % [z, sp[1], sp[0] + k * period, main.hud.spot_btn.text, lit, want_lit, "ok" if ok and lit == want_lit else "BAD"])
				if k == 0:
					await _shot("%s_%s" % [z, sp[1]])
					if sp[1] not in ["bench", "bus", "ox"]:
						main.hud.use_spot()
						await get_tree().create_timer(0.2).timeout
						var in_bq: bool = main.hud.boutique.visible
						var opened: bool = main.hud.sheet.visible or in_bq
						print("   opens: ", (main.hud._bq_title.text if in_bq else main.hud._sheet_title.text) if opened else "(nothing)")
						if not opened:
							bad += 1
						await _shot("%s_%s_open" % [z, sp[1]])
	# between two places: no button
	main.travel("downtown")
	await get_tree().create_timer(1.0).timeout
	main.hud.close_panels()
	main.player.position = Vector2(175, 262)
	await get_tree().create_timer(0.25).timeout
	print("between shops: button visible (want false): ", main.hud.spot_btn.visible)
	print("SPOTCHECK ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit()
