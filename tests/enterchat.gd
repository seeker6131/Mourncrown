extends Node
## PC keyboard: Enter opens the chat box (it never did: the check looked at the box's own visible flag, which
## stays on while its bar is hidden). Typing + Enter sends the line and the box stays up; a click on the game
## takes the keys away, and Enter brings them back to the box. Nothing before the game starts or during the
## first dress-up. A clicked button (fishing buttons, a window's X) must not keep the keys: Space / Enter
## would press it again instead of fishing / chatting.
var main
var bad := 0
func ok(c: bool, m: String) -> void:
	print(("ok   " if c else "FAIL ") + m)
	if not c:
		bad += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _key(k: Key) -> void:
	var d := InputEventKey.new()
	d.physical_keycode = k
	d.keycode = k
	d.pressed = true
	Input.parse_input_event(d)
	await wait(0.05)
	var u: InputEventKey = d.duplicate()
	u.pressed = false
	Input.parse_input_event(u)
	await wait(0.15)
func _click(p: Vector2) -> void:
	for down in [true, false]:
		var e := InputEventMouseButton.new()
		e.button_index = MOUSE_BUTTON_LEFT
		e.pressed = down
		e.position = get_viewport().get_final_transform() * p
		e.global_position = e.position
		Input.parse_input_event(e)
		await wait(0.06)
	await wait(0.1)
func _center(c: Control) -> Vector2:
	return c.get_global_transform_with_canvas() * (c.size / 2)
func _feed_has(t: String) -> bool:
	for l in main.hud.chat_feed.get_children():
		if l is Label and l.text.ends_with(t):
			return true
	return false
func _ready() -> void:
	# a sped-up clock (the x10 / x60 buttons offline) must not carry over into a new game: the old save kept it,
	# so the next game got hungry 60 times faster and fainted (a player who has fainted cannot wave or walk)
	Game.time_scale = 60.0
	Game.reset_game()
	ok(Game.time_scale == 1.0, "a new game runs the clock at normal speed (was x%s)" % Game.time_scale)
	Game.onboarded = true
	Prefs.orientation = "auto"; Prefs.zoom = 0; Prefs.ui_size = 0; Prefs.font_size = 0
	main = load("res://scenes/main.tscn").instantiate(); add_child(main); _run()
func _run() -> void:
	var h = main.hud
	await wait(0.6)
	await _key(KEY_ENTER)
	ok(not h.chat_bar.visible, "Enter on the start screen does not open the chat")
	main.start_screen.enter()
	await wait(1.0)
	main.travel("plaza")
	await wait(1.0)
	await _key(KEY_ENTER)
	ok(h.chat_bar.visible, "Enter opens the chat box")
	ok(h.chat_edit.has_focus(), "the typing goes into it")
	ok(h.typing(), "the game knows the player is typing (WASD / E / Space do not act)")
	h.chat_edit.insert_text_at_caret("ทดสอบแชท")
	await _key(KEY_ENTER)
	ok(_feed_has("ทดสอบแชท"), "Enter sends the line (it shows in the chat feed)")
	ok(h.chat_bar.visible and h.chat_edit.has_focus() and h.chat_edit.text == "", "the box stays up, empty, ready for the next line")
	# in the browser a click on the game takes the keys from the box (its text box loses the focus);
	# here the same by hand. Enter gives them back without losing the text
	h.chat_edit.insert_text_at_caret("ครึ่ง")
	h.chat_edit.release_focus()
	await wait(0.1)
	ok(not h.typing(), "keys away from the box: the game has them again (walk, E, Space)")
	await _key(KEY_ENTER)
	ok(h.chat_edit.has_focus() and h.chat_edit.text == "ครึ่ง", "Enter puts the keys back in the box, text kept")
	# its close button shuts it; Enter opens it again
	var close: Button = null
	for b in h.chat_bar.get_children():
		if b is Button and b.text == "ปิด":
			close = b
	await _click(_center(close))
	ok(not h.chat_bar.visible, "the box's ปิด button shuts it")
	await _key(KEY_ENTER)
	ok(h.chat_bar.visible and h.chat_edit.has_focus(), "Enter opens it again")
	await _click(_center(close))
	# every button the player can click leaves the keys alone
	var grabbers := []
	for b in h.find_children("*", "BaseButton", true, false):
		if b.focus_mode != Control.FOCUS_NONE:
			grabbers.append(str(b.get_path()).get_file() + " " + str(b.get("text") if b.get("text") else b.get("tooltip_text")))
	ok(grabbers.is_empty(), "no HUD button can take the keyboard focus %s" % [grabbers])
	# fishing: click the cast button with the mouse, then Space pulls and Enter chats (not a second cast)
	main.travel("fishing")
	await wait(1.2)
	Game.add_item("rod", 1)
	Game.add_item("bait", 5)
	h._fish_sync()
	await wait(0.4)
	var cast: TextureButton = h._fish_cast_btn.get_node("btn")
	ok(cast.is_visible_in_tree() and not cast.disabled, "the cast button is up")
	await _click(_center(cast))
	ok(h._fish_state != "", "a click on the cast button casts")
	ok(get_viewport().gui_get_focus_owner() == null, "a clicked fishing button does not keep the keys (focus: %s)" % [get_viewport().gui_get_focus_owner()])
	await _key(KEY_ENTER)
	ok(h.chat_bar.visible, "Enter opens chat while fishing")
	await _click(_center(close))
	main.stop_fishing()
	h._fish_state = ""
	# Esc shuts the open window (PC); with nothing open it does nothing
	for w in [["bag", func(): h.open_bag()], ["emotes", func(): h.open_emotes()], ["settings", func(): h.open_settings()],
			["map", func(): h._open_map()], ["friends", func(): h.open_friends()]]:
		w[1].call()
		await wait(0.3)
		ok(h.window_open(), "%s: open" % w[0])
		await _key(KEY_ESCAPE)
		ok(not h.window_open(), "%s: Esc shuts it" % w[0])
	await _key(KEY_ESCAPE)
	ok(not h.window_open() and not h.chat_bar.visible, "Esc with nothing open does nothing")
	# first dress-up: no chat on Enter
	Game.onboarded = false
	await _key(KEY_ENTER)
	ok(not h.chat_bar.visible, "Enter does nothing during the first dress-up")
	Game.onboarded = true
	print("RESULT ", "PASS" if bad == 0 else "FAIL %d" % bad)
	get_tree().quit(0 if bad == 0 else 1)
