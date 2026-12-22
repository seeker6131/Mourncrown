extends Node
## every button of the HUD and its windows, on every screen shape, UI size and text size: on the screen (nothing cut
## off at an edge or a corner), big enough for a thumb, and the always-there buttons do not cover each other
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	if not c:
		print("FAIL " + m)
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/btnaudit_%s.png" % [d, n])
## every button shown inside a window: [name, rect]
func _buttons(win: Control) -> Array:
	var out := []
	for b in win.find_children("*", "BaseButton", true, false):
		if b.is_visible_in_tree():
			out.append([b.text if b is Button else b.name, _rect(b), b])
	return out
var smallest := {}        # window -> [height, button text, tag]
func _window(tag: String, what: String, win: Control) -> void:
	await wait(0.25)
	var vis := get_viewport().get_visible_rect()
	ok(win.is_visible_in_tree(), "%s: %s opens" % [tag, what])
	var wr := _rect(win)
	ok(vis.grow(1.0).encloses(wr), "%s: the %s window %s is on the screen %s" % [tag, what, wr, vis])
	for b in _buttons(win):
		var r: Rect2 = b[1]
		# inside a scrolling list a button may be scrolled out of view: only the ones in view count
		var sc: ScrollContainer = null
		var n: Node = b[2].get_parent()
		while n and n != win:
			if n is ScrollContainer:
				sc = n
				break
			n = n.get_parent()
		if sc:
			# in a list only the part in the list's view is drawn (the rest scrolls into view): that part counts
			var sr := _rect(sc)
			ok(vis.grow(1.0).encloses(sr), "%s: the %s list %s is on the screen" % [tag, what, sr])
			if not sr.intersects(r):
				continue
			r = r.intersection(sr)
		ok(vis.grow(1.0).encloses(r), "%s: %s button '%s' %s is on the screen" % [tag, what, b[0], r])
		var key := what
		if not smallest.has(key) or r.size.y < smallest[key][0]:
			smallest[key] = [r.size.y, b[0], tag]
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true; Game.coins = 5000
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); main.npcs_on = true; add_child(main); _run()   # with the townsfolk (off in the game)
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	var shots := 0
	for zone in ["downtown", "fishing", "farm"]:
		main.travel(zone)
		await wait(1.2)
		for shape in [Vector2i(1280, 720), Vector2i(900, 415), Vector2i(915, 330), Vector2i(412, 860), Vector2i(360, 640)]:
			get_window().size = shape
			await wait(0.4)
			for u in [0, 1, 2]:
				for f in [0, 2]:
					Prefs.ui_size = u
					Prefs.font_size = f
					main.rebuild_hud()
					Avatar.chat_feed = Callable()
					await wait(0.3)
					var h = main.hud
					var tag := "%s %dx%d ui%d font%d" % [zone, shape.x, shape.y, u, f]
					var vis := get_viewport().get_visible_rect()
					# --- the icon bar: every button whole on the screen, thumb-sized
					for b: Control in h.bar.get_children():
						var r := _rect(b)
						ok(vis.grow(0.5).encloses(r), "%s: bar button '%s' %s is on the screen %s" % [tag, b.tooltip_text, r, vis])
						ok(r.size.x >= 32.0 and r.size.y >= 32.0, "%s: bar button '%s' is %s" % [tag, b.tooltip_text, r.size])
					var bar_r := _rect(h.bar)
					if zone == "downtown":
						# --- the place button (stand at the bus stop)
						main.player.position.x = 548
						await wait(0.4)
						ok(h.spot_btn.is_visible_in_tree(), "%s: the place button shows at the bus stop" % tag)
						var sr := _rect(h.spot_btn)
						ok(vis.grow(0.5).encloses(sr), "%s: the place button %s is on the screen" % [tag, sr])
						ok(not sr.intersects(bar_r.grow(-0.5)), "%s: the place button %s is clear of the bar %s" % [tag, sr, bar_r])
						ok(sr.size.y >= 32.0, "%s: the place button is %s" % [tag, sr.size])
						# --- every window
						h.open_bag()
						await _window(tag, "bag", h.sheet)
						h.open_settings()
						await _window(tag, "settings", h.sheet)
						if shots < 4 and u == 0 and f == 2:
							shots += 1
							await _shot("settings_%dx%d" % [shape.x, shape.y])
						h.close_panels()
						h._open_wardrobe()
						await _window(tag, "wardrobe", h.wardrobe)
						h.close_panels()
						h.open_boutique("shop")
						await _window(tag, "shop", h.boutique)
						h.close_panels()
						h.open_boutique("salon")
						await _window(tag, "salon", h.boutique)
						h.close_panels()
						h._open_map()
						await _window(tag, "taxi", h.map_panel)
						h.close_panels()
						h.open_friends()
						await _window(tag, "friends", h.social_win.panel)
						h.close_panels()
						h.open_emotes()
						await _window(tag, "emotes", h.emote_win.get_node("EmotePanel"))
						h.close_panels()
						h.open_id_card()
						await wait(0.2)
						var card: Control = h.id_card.get_child(0)
						var cr := _rect(card)
						ok(vis.encloses(cr), "%s: the ID card %s is on the screen" % [tag, cr])
						h.close_panels()
						# --- the menu over another character's head, at both ends of the screen
						var n: Avatar = null
						for c in main.npcs:
							if c.visible:
								n = c
								break
						if n:
							var inv: Transform2D = get_viewport().get_canvas_transform().affine_inverse()
							for side in [0.03, 0.97]:
								n.position.x = (inv * Vector2(vis.size.x * side, 0)).x
								main.npc_hold(n, 3.0)
								h.open_person_menu(n)
								await wait(0.2)
								await _window(tag, "person menu", h.person_menu)
								h.close_person_menu()
					elif zone == "farm":
						# --- the farm tools: on the screen, thumb-sized; the message line never covers them
						h.close_panels()
						await wait(0.2)
						ok(h.farm_bar.is_visible_in_tree(), "%s: the farm tools show" % tag)
						var fr := _rect(h.farm_bar)
						ok(vis.grow(0.5).encloses(fr), "%s: the farm tools %s are on the screen" % [tag, fr])
						for b in h.farm_bar.find_children("*", "BaseButton", true, false):
							if b.is_visible_in_tree():
								var r := _rect(b)
								ok(vis.grow(0.5).encloses(r), "%s: farm button %s is on the screen" % [tag, r])
								ok(r.size.x >= 32.0 and r.size.y >= 32.0, "%s: farm button is %s" % [tag, r.size])
						h.show_toast("ปลูกแล้ว รดน้ำทุกวันนะ ผักจะโตเร็วขึ้นและได้ผลผลิตมากขึ้น")
						await wait(0.1)
						var tr := _rect(h.toast_lbl)
						ok(not tr.grow(-0.5).intersects(fr), "%s: the message line %s is clear of the farm tools %s" % [tag, tr, fr])
						ok(vis.grow(0.5).encloses(tr), "%s: the message line %s is on the screen" % [tag, tr])
					else:
						# --- the fishing buttons
						await wait(0.3)
						for b in [h._fish_cast_btn, h._fish_pull_btn, h._fish_sell_btn]:
							if b.is_visible_in_tree():
								var r := _rect(b)
								ok(vis.grow(0.5).encloses(r), "%s: fishing button %s is on the screen" % [tag, r])
								ok(not r.intersects(bar_r.grow(-0.5)), "%s: fishing button %s is clear of the bar %s" % [tag, r, bar_r])
								ok(r.size.y >= 32.0, "%s: fishing button is %s" % [tag, r.size])
					if shots < 12 and u == 2 and f == 0 and shape.x < 500:
						shots += 1
						await _shot("%s_%dx%d_ui2" % [zone, shape.x, shape.y])
	for k in smallest:
		print("smallest button in %s: %.1f px '%s' (%s)" % [k, smallest[k][0], smallest[k][1], smallest[k][2]])
	print("BTNAUDIT %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
