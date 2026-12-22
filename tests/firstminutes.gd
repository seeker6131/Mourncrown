extends Node
## A new player's first minutes and the pop-ups that open by themselves (owner, 22 Dec), against the real server code
## (CITYLIFE_SERVER, CITYLIFE_TOKEN: a fresh account):
## 1. after the checkpoint the game shows how to walk, on every shape of screen, clear of the way sign and the buttons;
##    a finger on it walks; once walked it is gone for good
## 2. walking through the farm to the pier opens no farming window; someone with seeds gets it, and so does the first tap
##    on a plot
## 3. the pier says to cast; the pull button is dim until the fish is on, pressing it early loses nothing; the first fish
##    bites in seconds and is always caught; then the sale is shown; a push on the stick takes the line in
## 4. the Christmas set's window: once, puts the set on
## 5. "what is new": not for a new player, once for a returning one, after the gift; fits its window
var main
var bad := 0

func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1

func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout

func shot(n: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s/shots/first_%s.png" % [OS.get_user_data_dir(), n])

func settle() -> void:
	for i in 40:
		await wait(0.1)
		if Net._queue.is_empty() and not Net._inflight:
			break
	Net.refresh()
	await Net.state_applied

func server(set_ := {}) -> Dictionary:
	var r: Dictionary = await Net._request("/__state", HTTPClient.METHOD_POST if not set_.is_empty() else HTTPClient.METHOD_GET, JSON.stringify(set_))
	return r.data

func box(c: Control) -> Rect2:
	return c.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, c.size)

func drag(from: Vector2, off: Vector2, secs: float) -> void:
	var b := InputEventMouseButton.new()
	b.button_index = MOUSE_BUTTON_LEFT; b.pressed = true; b.position = from; b.global_position = from
	get_viewport().push_input(b, true)
	await get_tree().process_frame
	var m := InputEventMouseMotion.new()
	m.position = from + off; m.global_position = from + off; m.relative = off; m.button_mask = MOUSE_BUTTON_MASK_LEFT
	get_viewport().push_input(m, true)
	await wait(secs)
	var u := InputEventMouseButton.new()
	u.button_index = MOUSE_BUTTON_LEFT; u.pressed = false; u.position = from + off; u.global_position = from + off
	get_viewport().push_input(u, true)
	await get_tree().process_frame

func rebuild() -> void:
	main.rebuild_hud()
	main.hud.close_panels()       # (it opens the settings, where the sizes are chosen)

func title() -> String:
	return main.hud._sheet_title.text if main.hud.sheet.visible else ""

func _ready() -> void:
	if not Net.enabled:
		print("FIRSTMINUTES SKIP (no CITYLIFE_SERVER)")
		get_tree().quit()
		return
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	Prefs.walked = false; Prefs.news_seen = ""
	get_window().size = Vector2i(412, 860)
	Net.token = OS.get_environment("CITYLIFE_TOKEN")
	Net.start_login()
	await Net.logged_in
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await wait(0.6)
	main.start_screen.enter()
	await wait(0.8)
	var h = main.hud
	ok(main.checkpoint_open() and not h.walk_tip.visible and title() == "", "at the checkpoint's windows: no lesson, no pop-up")
	await wait(0.7)
	ok(Prefs.news_seen == Updates.newest() and title() == "", "a new player is not told what is new")
	main.checkpoint._take("rod")
	await settle()
	# --- 4. the Christmas set, right after the checkpoint (this account applied for the closed beta)
	await wait(0.8)
	for shape in [Vector2i(860, 412), Vector2i(1366, 768), Vector2i(360, 640), Vector2i(412, 860)]:
		get_window().size = shape
		await wait(0.4)
		ok(title() == "ของขวัญคริสต์มาส", "%s: the gift's window is up" % shape)
		ok(not h.walk_tip.visible, "%s: the walking lesson waits" % shape)
		var vis := get_viewport().get_visible_rect()
		for n in ["GiftWear", "GiftLater"]:
			var b: Button = h.sheet.find_child(n, true, false)
			ok(b != null and vis.encloses(box(b)) and box(h._sheet_scroll).grow(1.0).encloses(box(b)), "%s: %s is in the window, no scrolling needed" % [shape, n])
		await shot("gift_%dx%d" % [shape.x, shape.y])
	h.sheet.find_child("GiftWear", true, false).pressed.emit()
	await settle()
	var st := await server()
	var worn: Dictionary = st.player.outfit
	var set_: Dictionary = Game.gift_outfit(st.player.sex)
	ok(set_.size() == 3 and set_.values().all(func(id): return id in worn.values()) and title() == "", "one tap: worn, on the server too %s" % [worn.values()])
	ok(int(st.gifts.get("seen", 0)) > 0, "the server knows it was shown")
	# --- 1. how to walk
	for shape in [Vector2i(412, 860), Vector2i(360, 640), Vector2i(860, 412), Vector2i(915, 330), Vector2i(1366, 768)]:
		get_window().size = shape
		await wait(0.3)
		for u in [0, 2]:
			Prefs.ui_size = u
			rebuild()
			h = main.hud
			await wait(0.8)
			var tag := "%dx%d ui%d" % [shape.x, shape.y, u]
			ok(h.walk_tip.visible, "%s: the walking lesson is up" % tag)
			var vis := get_viewport().get_visible_rect()
			var stick: Rect2 = h.walk_tip.get_child(0).get_global_transform_with_canvas() * Rect2(Vector2.ZERO, h.walk_tip.get_child(0).size)
			var words := box(h._walk_lbl)
			ok(vis.encloses(words) and vis.encloses(stick), "%s: on the screen (words %s, stick %s of %s)" % [tag, words, stick, vis.size])
			var sign_: Rect2 = main._way_sign.get_global_transform_with_canvas() * (main._way_sign.get_meta("box") as Rect2)
			ok(not words.intersects(sign_) and not words.intersects(box(h.guide_pill)) and not stick.intersects(sign_), "%s: clear of the way sign and the button" % tag)
			var me: Rect2 = main.player.get_global_transform_with_canvas() * Rect2(-12, -44, 24, 42)
			ok(not words.intersects(me), "%s: the words are not over the character %s" % [tag, me])
			var under := []
			for b in h.root.find_children("*", "BaseButton", true, false):
				if b.is_visible_in_tree() and box(b).intersects(words.merge(stick)):
					under.append(str(b.name))
			ok(under.is_empty(), "%s: over no button %s" % [tag, under])
			var at: Vector2 = h.walk_tip.get_global_transform_with_canvas().origin
			ok(h.joystick.get_global_rect().has_point(at), "%s: a finger there brings up the stick" % tag)
			await shot("walk_%dx%d_ui%d" % [shape.x, shape.y, u])
	Prefs.ui_size = 0
	get_window().size = Vector2i(412, 860)
	rebuild()
	h = main.hud
	await wait(0.6)
	var x0: float = main.player.position.x
	await drag(h.walk_tip.get_global_transform_with_canvas().origin, Vector2(40, 0), 0.8)
	ok(main.player.position.x > x0 + 20.0, "a finger dragged on the lesson walks (%.0f -> %.0f)" % [x0, main.player.position.x])
	await wait(0.2)
	ok(Prefs.walked and not h.walk_tip.visible, "walked: the lesson is gone")
	# --- 2. the farm on the way
	main._build_zone("farm", 1)
	await wait(0.4)
	ok(title() == "", "walking through the farm with a rod: no window in the way")
	h.farm_tap(0)
	await wait(0.2)
	ok(title() == "วิธีปลูกผัก", "the first tap on a plot: how farming works")
	h.close_panels()
	h.farm_tap(0)
	await wait(0.2)
	ok(title() != "วิธีปลูกผัก" and title() != "", "the next one, still no seeds: where to buy them (%s)" % title())
	h.close_panels()
	await server({"storage": {"rod": 1, "bait": 30, "seed_spinach": 10}})
	await settle()
	main._build_zone("immigration")
	rebuild()                # the game opened again
	h = main.hud
	main._build_zone("farm", 1)
	await wait(0.4)
	ok(title() == "วิธีปลูกผัก", "someone with seeds who never planted gets it on arriving")
	h.close_panels()
	# --- 3. the pier
	main._build_zone("fishing", 1)
	await wait(4.0)
	ok(h._fish_teach == "cast" and h.fish_box.visible and h._fish_label.text.contains("โยนเบ็ด"), "at the pier: cast now (%s)" % h._fish_label.text.replace("\n", " "))
	ok(not h.guide_pill.visible or not box(h.guide_pill).intersects(box(h._fish_label)), "the words are not over the first-steps button")
	await shot("pier")
	var bait: int = Game.count("bait")
	h._fish_cast()
	var pull: TextureButton = h._fish_pull_btn.get_node("btn")
	ok(h._fish_state == "wait" and h._fish_pull_btn.modulate.a < 0.9, "cast: the pull button is dim")
	await shot("wait")
	pull.pressed.emit()
	await wait(0.2)
	ok(h._fish_state == "wait" and main.fishing and h._fish_label.text.contains("ยังไม่กิน"), "pulling before the bite: told to wait, the line stays out")
	var t0 := Time.get_ticks_msec()
	while h._fish_state == "wait" and Time.get_ticks_msec() - t0 < 8000:
		await wait(0.05)
	ok(h._fish_state == "bite" and Time.get_ticks_msec() - t0 < 5000, "the first fish bites in seconds (%.1f s)" % ((Time.get_ticks_msec() - t0) / 1000.0))
	ok(h._fish_pull_btn.modulate.a > 0.9, "and the pull button lights up")
	await shot("bite")
	await wait(3.0)
	ok(h._fish_state == "bite", "it waits for a slow finger (3 s later still on)")
	await h._fish_pull()
	await settle()
	st = await server()
	var fish: Array = st.storage.keys().filter(func(k): return str(k).begins_with("fish_"))
	ok(fish.size() == 1 and not str(fish[0]).begins_with("fish_junk") and int(st.guide.get("fish", 0)) == 1, "a real fish in the bag, on the server: %s" % [fish])
	ok(int(Game.count("bait")) == bait - 1, "for one bait")
	await wait(0.6)
	ok(h._fish_teach == "sell" and h.guide_pill.visible, "next: the sale, and the reward's button is up")
	await shot("sell")
	# the usual rules from the second fish on; walking off takes the line in
	h._fish_cast()
	ok(h._fish_t > 7.0 and h._fish_label.text.begins_with("รอปลา"), "the second fish takes its time (%.0f s)" % h._fish_t)
	await wait(0.3)
	x0 = main.player.position.x
	await drag(Vector2(80, 640), Vector2(40, 0), 1.2)
	ok(h._fish_state == "" and not main.fishing and main.player.position.x > x0 + 10.0, "a push on the stick takes the line in and walks on")
	Game.sell_item(str(fish[0]), 1)
	await settle()
	await wait(0.3)
	ok(h._fish_teach == "", "sold: nothing left to show")
	h._fish_cast()
	h.joystick.vector = Vector2(1, 0)        # held since before the cast: it does not end the cast
	h.joystick._held = true
	await wait(1.0)
	ok(h._fish_state == "wait", "a stick still held from walking does not take the line in")
	h.joystick.release()
	await wait(0.1)
	h._fish_end("เก็บเบ็ดแล้ว", "")
	# --- 5. what is new: a returning player, once, after the gift's window
	Game.changed.disconnect(h._on_state_changed)       # (its toasts are not what is tested here)
	main.player.outfit = Catalog.default_outfit(main.player.sex)
	await server({"gifts": {"xmas": 1797900000000}})
	await settle()
	Game.gift_shown = false                 # (as on the next visit)
	Prefs.news_seen = "an older one"
	await wait(0.8)
	ok(title() == "ของขวัญคริสต์มาส", "someone who came before the window existed gets it on their next visit, before the news (%s)" % title())
	h.sheet.find_child("GiftLater", true, false).pressed.emit()
	await wait(0.1)
	ok(title() == "" and main.player.outfit.get("hat", "") != "hat_xmas_santa", "later: closed, still in their own clothes")
	await wait(0.8)
	ok(title() == "มีอะไรใหม่" and Prefs.news_seen == Updates.newest(), "then what is new")
	for shape in [Vector2i(412, 860), Vector2i(860, 412), Vector2i(1366, 768)]:
		get_window().size = shape
		await wait(0.4)
		await shot("news_%dx%d" % [shape.x, shape.y])
	h.close_panels()
	await wait(1.2)
	ok(title() == "", "each of them once")
	ok(Updates.since(Updates.newest()).is_empty() and Updates.since("").size() == 1, "nothing for someone up to date, the newest one for someone who never saw any")
	var ids := {}
	var emoji := false
	for u in Updates.LIST:
		ids[u.id] = true
		for line in u.lines:
			for i in str(line).length():
				emoji = emoji or str(line).unicode_at(i) > 0x2190
	ok(ids.size() == Updates.LIST.size() and not emoji, "every update has its own id, no emoji")
	print("FIRSTMINUTES PASS" if bad == 0 else "FIRSTMINUTES FAIL %d" % bad)
	get_tree().quit()
