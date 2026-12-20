extends Node
## the chat log at the left of the screen keeps clear of the sign at the left end of the street (the arrow and the
## name of the zone next door that way, and a new player's "ทางไป..." plate over it): with the player at the left
## end and five lines of chat, in every screen shape, UI size and zoom, the two do not overlap and the log stays on
## the screen; with no lines the log is back at its place
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/feedsign_%s.png" % [d, n])
	print("shot ", n)
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 50
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	get_window().size = Vector2i(1280, 720)
	main.travel("plaza")
	await wait(1.2)
	for g in ["", "fishing"]:
		main.guide = g
		main._add_exit_arrows()
		for shape in [Vector2i(1280, 720), Vector2i(900, 415), Vector2i(915, 330), Vector2i(412, 860)]:
			get_window().size = shape
			await wait(0.4)
			for u in [0, 2]:
				Prefs.ui_size = u
				main.rebuild_hud()
				Avatar.chat_feed = Callable()    # only this test's lines: a townsperson talking would bring the log back mid-check
				for z in [0, 2]:
					Prefs.zoom = z
					main.apply_display()
					main.player.position.x = 70.0
					await wait(0.5)
					var h = main.hud
					for i in 5:
						h.add_feed_line("ต้นกล้า", "บรรทัดแชทที่ %d ยาวพอให้เห็นว่ากล่องแชทอยู่ตรงไหน" % (i + 1))
					await wait(0.3)
					var tag := "%s %dx%d ui%d zoom%d" % [g if g != "" else "-", shape.x, shape.y, u, z]
					var sr: Rect2 = main.left_sign_rect()
					var fr: Rect2 = h.chat_feed.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.chat_feed.size)
					var vis := get_viewport().get_visible_rect()
					ok(sr.has_area(), tag + ": the sign at the left end is there")
					ok(not fr.intersects(sr), "%s: the chat log %s is clear of the sign %s (log at %.0f)" % [tag, fr, sr, h.chat_feed.offset_left])
					ok(fr.end.x <= vis.end.x + 0.5, "%s: the log stays on the screen (right edge %.0f of %.0f)" % [tag, fr.end.x, vis.end.x])
					if u == 0 and z == 0 and shape.x == 1280:
						await _shot("1280_" + (g if g != "" else "plain"))
					for c in h.chat_feed.get_children():
						h.chat_feed.remove_child(c)
						c.queue_free()
					await wait(0.2)
					ok(absf(h.chat_feed.offset_left - h.FEED_LEFT) < 0.6, "%s: with no lines the log is back at its place (%.1f)" % [tag, h.chat_feed.offset_left])
	Prefs.ui_size = 0
	Prefs.zoom = 0
	main.rebuild_hud()
	main.apply_display()
	get_window().size = Vector2i(1280, 720)
	await wait(0.4)
	print("FEEDSIGN %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
