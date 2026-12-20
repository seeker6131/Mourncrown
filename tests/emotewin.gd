extends Node
## the emote button opens a window in the middle of the screen (not a row in the bottom-right corner): big buttons,
## each with your own character doing the emote. Every screen shape, UI size and text size: the window is centred and
## on the screen, its buttons are big and inside it; real finger taps: a button does the emote and shuts the window,
## a tap outside / its X / the emote button's spot shut it without walking, and once shut nothing catches taps
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
## a finger tap at a point of the game's canvas: down, then up a moment later at the same spot
func _tap(p: Vector2) -> void:
	var d := InputEventScreenTouch.new()
	d.index = 0
	d.pressed = true
	d.position = get_viewport().get_final_transform() * p
	Input.parse_input_event(d)
	await wait(0.06)
	var u := InputEventScreenTouch.new()
	u.index = 0
	u.pressed = false
	u.position = d.position
	Input.parse_input_event(u)
	await wait(0.12)
func _rect(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)
func _shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	var d := OS.get_user_data_dir() + "/shots"
	DirAccess.make_dir_recursive_absolute(d)
	get_viewport().get_texture().get_image().save_png("%s/emotewin_%s.png" % [d, n])
func _tile(h, tip: String) -> Button:
	for b in h.bar.get_children():
		if b is Button and b.tooltip_text == tip:
			return b
	return null
func _cards(h) -> Array:
	return h.emote_win.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("emote"))
func _card(h, kind: String) -> Button:
	for b in _cards(h):
		if b.get_meta("emote") == kind:
			return b
	return null
func _ready() -> void:
	Game.reset_game(); Game.onboarded = true
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	main.travel("plaza")
	await wait(1.2)
	Avatar.chat_feed = Callable()          # townsfolk talk must not move things while measuring
	# a purple top and purple hair: the pictures must wear the same colours as the player
	main.player.setup(main.player.sex, main.player.outfit, main.player.display_name, Catalog.HAIR_TINTS[9], Catalog.TOP_TINTS[5])
	main.player.refresh()
	var shots := 0
	for shape in [Vector2i(1280, 720), Vector2i(900, 415), Vector2i(915, 330), Vector2i(412, 860), Vector2i(360, 640)]:
		get_window().size = shape
		await wait(0.5)
		for u in [0, 2]:
			for f in [0, 2]:
				Prefs.ui_size = u
				Prefs.font_size = f
				main.rebuild_hud()
				Avatar.chat_feed = Callable()
				await wait(0.4)
				var h = main.hud
				var tag := "%dx%d ui%d font%d" % [shape.x, shape.y, u, f]
				var vis := get_viewport().get_visible_rect()
				var px: float = get_viewport().get_final_transform().get_scale().x   # canvas px -> window px
				var tile := _tile(h, "อีโมต")
				ok(tile != null, "%s: the emote button is on the bar" % tag)
				if tile == null:
					continue
				# --- open it with a finger
				await _tap(_rect(tile).get_center())
				await wait(0.2)
				ok(h.emote_win.visible, "%s: tapping the emote button opens the window" % tag)
				var p: Control = h.emote_win.get_node("EmotePanel")
				var pr := _rect(p)
				ok(vis.grow(-2.0).encloses(pr), "%s: the window %s is on the screen %s" % [tag, pr, vis])
				var off := pr.get_center() - vis.get_center()
				ok(off.length() < 2.0, "%s: the window is in the middle (off by %s)" % [tag, off])
				var cards := _cards(h)
				ok(cards.size() == 2, "%s: %d emote buttons" % [tag, cards.size()])
				for b in cards:
					var br := _rect(b)
					var k: String = b.get_meta("emote")
					ok(pr.grow(-8.0).encloses(br), "%s: the %s button is inside the window" % [tag, k])
					ok(br.size.x >= 96 and br.size.y >= 96, "%s: the %s button is big (%s px)" % [tag, k, br.size])
					ok(br.size.x * px >= 48 and br.size.y * px >= 48, "%s: the %s button is %s window px" % [tag, k, br.size * px])
					var l: Label = b.find_children("*", "Label", false, false)[0]
					var lr := _rect(l)
					ok(br.grow(-2.0).encloses(lr) and l.text != "", "%s: the %s name %s is inside its button %s" % [tag, k, lr, br])
				# the pictures: your character, your colours, doing the emote
				var pl: Avatar = main.player
				for k in h._emote_pics:
					var a: Avatar = h._emote_pics[k]
					ok(a.sex == pl.sex and a.outfit == pl.outfit and a.hair_tint == pl.hair_tint and a.top_tint == pl.top_tint,
						"%s: the %s picture wears your look" % [tag, k])
				var wv: Avatar = h._emote_pics["wave"]
				ok(wv.action == ("wave" if pl.has_pose("wave") else ""), "%s: the wave picture waves (%s)" % [tag, wv.action])
				ok(h._emote_pics["angry"]._fx == "angry", "%s: the angry picture has the angry face" % tag)
				if shots < 6 and (u == 0 or shape.x < 500) and f == 0:
					shots += 1
					await wait(0.3)
					await _shot("%dx%d_ui%d" % [shape.x, shape.y, u])
				# --- a tap outside the window shuts it and does not walk
				await wait(0.35)
				var at := pl.position
				var outside := Vector2(vis.position.x + 30, vis.get_center().y)
				await _tap(outside)
				await wait(0.5)
				ok(not h.emote_win.visible, "%s: a tap outside shuts the window" % tag)
				ok(pl.position.distance_to(at) < 1.0, "%s: ... and does not walk (moved %.1f)" % [tag, pl.position.distance_to(at)])
				ok(h.emote_win.process_mode == Node.PROCESS_MODE_DISABLED, "%s: the pictures stop while shut" % tag)
				# --- its X
				await _tap(_rect(tile).get_center())
				await wait(0.4)
				var x: Control = p.get_child(0)
				await _tap(_rect(x).get_center())
				await wait(0.2)
				ok(not h.emote_win.visible, "%s: the X shuts the window" % tag)
				# --- the emote button's spot again: shuts it, does not open it again
				await _tap(_rect(tile).get_center())
				await wait(0.4)
				await _tap(_rect(tile).get_center())
				await wait(0.3)
				ok(not h.emote_win.visible, "%s: tapping the emote button again shuts it" % tag)
				# --- wave
				await _tap(_rect(tile).get_center())
				await wait(0.4)
				pl.action = ""
				var wc := _card(h, "wave")
				await _tap(_rect(wc).get_center())
				await wait(0.1)
				ok(not h.emote_win.visible, "%s: choosing an emote shuts the window" % tag)
				var said: bool = pl._bubble != null and is_instance_valid(pl._bubble)
				ok(pl.action == "wave" or (not pl.has_pose("wave") and said), "%s: the wave button waves (%s)" % [tag, pl.action])
				await wait(1.5)
				# --- angry
				await _tap(_rect(tile).get_center())
				await wait(0.4)
				pl.hold_fx("")
				await _tap(_rect(_card(h, "angry")).get_center())
				await wait(0.1)
				ok(not h.emote_win.visible and pl._fx == "angry", "%s: the angry button shows the angry face" % tag)
				# --- once shut, taps reach the HUD again: the bag opens
				await _tap(_rect(_tile(h, "กระเป๋า")).get_center())
				await wait(0.3)
				ok(h.sheet.visible, "%s: after it shuts, the bag button works" % tag)
				# --- opening it shuts the bag; opening a window shuts it
				h._toggle_emotes()
				await wait(0.1)
				ok(h.emote_win.visible and not h.sheet.visible, "%s: the emote window shuts the bag" % tag)
				h.open_bag()
				await wait(0.1)
				ok(not h.emote_win.visible and h.sheet.visible, "%s: the bag shuts the emote window" % tag)
				h.close_panels()
				pl.hold_fx("")
				await wait(0.2)
	print("EMOTEWIN %s (%d failed)" % ["PASS" if bad == 0 else "FAIL", bad])
	get_tree().quit(1 if bad else 0)
