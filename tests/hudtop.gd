extends Node
## the top-left corner: the money, the fullness and aggression meters and the first-steps button stay apart, every
## text size and UI size, landscape and portrait: nothing overlaps and nothing runs off the screen
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _shot(n: String, r: Rect2) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	var img := get_viewport().get_texture().get_image()
	img.get_region(Rect2i(r)).save_png("%s/hudtop_%s.png" % [d, n])
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 9999480
	Game.hunger = 73.0; Game.aggression = 51.0
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
## the screen rectangle a control's drawn part covers
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	main.travel("downtown")
	await wait(1.2)
	var h = main.hud
	for shape in [Vector2i(900, 415), Vector2i(1280, 720), Vector2i(412, 860), Vector2i(915, 330)]:
		get_window().size = shape
		await wait(0.5)
		for u in 3:
			for f in 3:
				Prefs.ui_size = u
				Prefs.font_size = f
				main.rebuild_hud()
				await wait(0.3)
				h = main.hud
				h.refresh_money()
				h.guide_pill.visible = true
				h.guide_pill.text = "ภารกิจมือใหม่ 1/9"
				h.guide_pill.reset_size()
				await wait(0.2)
				var tag := "%dx%d ui%d font%d" % [shape.x, shape.y, u, f]
				var coin: Control = h.coin_lbl.get_parent().get_child(0)
				var parts := {"coin": _rect(coin).grow(-4.0), "money": _rect(h.coin_lbl)}
				for k in h._top_meters:
					var fill: Control = h._top_meters[k][0]
					var frame: Control = fill.get_parent().get_child(0)
					parts[k] = _rect(frame)
					parts[k + "_num"] = _rect(h._top_meters[k][1])
				parts["pill"] = _rect(h.guide_pill)
				var keys := parts.keys()
				var clash := []
				for i in keys.size():
					for j in range(i + 1, keys.size()):
						var a: Rect2 = parts[keys[i]]
						var b: Rect2 = parts[keys[j]]
						if a.grow(-0.5).intersects(b.grow(-0.5)):
							clash.append("%s/%s" % [keys[i], keys[j]])
				ok(clash.is_empty(), "%s: nothing overlaps %s" % [tag, clash])
				var gap: float = parts["aggro"].position.y - parts["hunger"].end.y
				ok(gap >= 2.0, "%s: the meters are %.1f px apart" % [tag, gap])
				var vis := get_viewport().get_visible_rect()
				ok(vis.encloses(parts["pill"]), "%s: the first-steps button is on the screen" % tag)
				# the message line (a long one) runs over none of it and stays on the screen
				h.guide_pill.visible = true      # (the guide hides it while offline: up again for this check)
				h.show_toast("ค่าแท็กซี่ 85 เหรียญ เหรียญไม่พอ เดินไปทีละแมพได้ฟรีนะ")
				await wait(0.1)
				var tr := _rect(h.toast_lbl)
				var hit := []
				for k2 in parts:
					if (parts[k2] as Rect2).grow(-0.5).intersects(tr.grow(-0.5)):
						hit.append(k2)
				ok(hit.is_empty(), "%s: the message line %s runs over nothing %s" % [tag, tr, hit])
				ok(vis.grow(0.5).encloses(tr), "%s: the message line %s is on the screen" % [tag, tr])
				if shape == Vector2i(900, 415) or (u == 0 and f == 0):
					h.guide_pill.visible = true      # the guide hides it while offline: shown for the picture
					await _shot(tag.replace(" ", "_"), Rect2(0, 0, mini(shape.x, 420), mini(shape.y, 260)))
	print("HUDTOP %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
