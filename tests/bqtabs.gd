extends Node
## the dressing rooms' tabs: the clothes shop has seven (D to SSS), so its tabs take three rows. Nothing may cover
## a tab, no tab may run past the window's frame and the pieces keep at least a row of room: every text size,
## landscape, portrait and a short phone held sideways; the clothes shop, the VIP boutique and the salon.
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
	get_viewport().get_texture().get_image().save_png("%s/bqtabs_%s.png" % [d, n])
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 5000
	Game.vip_pass = true
	Prefs.orientation = "auto"
	Prefs.zoom = 0
	Prefs.ui_size = 0
	Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _check(tag: String) -> void:
	var h = main.hud
	var p: Control = h.boutique
	var inner := Rect2(Vector2(15, 15), p.size - Vector2(30, 30))     # inside the pink frame
	var tabs: Array = h._bq_tabs.get_children()
	var low := 0.0
	var right := 0.0
	var inside := true
	for b in tabs:
		var r := Rect2(h._bq_tabs.position + b.position, b.size)
		inside = inside and inner.encloses(r.grow(-0.5))
		low = maxf(low, r.end.y)
		right = maxf(right, r.end.x)
	var note: Label = h._bq_note
	var sc: ScrollContainer = h._bq_scroll
	ok(tabs.size() == h._bq_tab_list().size() and tabs.size() > 0, "%s: %d tabs" % [tag, tabs.size()])
	ok(inside, "%s: every tab inside the frame (right edge %.1f of %.1f, %d columns)" % [tag, right, inner.end.x, h._bq_tabs.columns])
	ok(note.position.y >= low, "%s: the note is under the tabs (%.1f >= %.1f)" % [tag, note.position.y, low])
	ok(sc.position.y >= note.position.y + note.size.y and note.size.y >= note.get_combined_minimum_size().y, "%s: the pieces are under the note (%.1f >= %.1f, note %.1f px)" % [tag, sc.position.y, note.position.y + note.size.y, note.size.y])
	ok(sc.position.y + sc.size.y <= inner.end.y + 0.5 and sc.size.y >= 66, "%s: the pieces fit, %.0f px tall" % [tag, sc.size.y])
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.6)
	main.travel("downtown")
	await wait(1.2)
	for shape in [Vector2i(1280, 720), Vector2i(720, 1280), Vector2i(915, 330)]:
		get_window().size = shape
		await wait(0.6)
		for f in 3:
			Prefs.font_size = f
			main.rebuild_hud()
			await wait(0.4)
			for mode in ["shop", "vip", "salon"]:
				main.hud.open_boutique(mode)
				await wait(0.3)
				if mode == "shop":
					main.hud._bq_tab = "SSS"
					main.hud._sync_boutique()
					await wait(0.3)
				var tag := "%dx%d font%d %s" % [shape.x, shape.y, f, mode]
				_check(tag)
				if mode == "shop" or (f == 2 and shape.x == 1280):
					await _shot("%dx%d_f%d_%s" % [shape.x, shape.y, f, mode])
				main.hud.close_panels()
	Prefs.font_size = 0
	print("BQTABS ", "PASS" if bad == 0 else "FAIL (%d)" % bad)
	get_tree().quit()
