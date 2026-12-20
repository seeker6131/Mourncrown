extends Node
## In the browser, typing goes through the page's own text box: the player taps the name field at the checkpoint,
## types, and presses OK. Meanwhile the phone's keyboard or browser bar can change the screen size, and the
## checkpoint window is built again with a new name field. The typed name must land in the new field (it used to
## go to the old one, gone by then: "Lambda capture at index 0 was freed", and the name was lost).
var main
var fails := 0
func ok(c: bool, what: String) -> void:
	print("ok   " if c else "FAIL ", what)
	if not c:
		fails += 1
func wait(s: float) -> void:
	await get_tree().create_timer(s).timeout
func _ob() -> Node:
	for c in main.get_children():
		if c.get_script() and str(c.get_script().resource_path).ends_with("onboarding.gd"):
			return c
	return null

func _ready() -> void:
	get_tree().create_timer(30.0).timeout.connect(func(): print("TYPEDNAME TIMEOUT"); get_tree().quit(1))
	Game.reset_game()
	main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	_run()

func _run() -> void:
	await wait(1.0)
	main.start_screen.enter()
	await wait(0.6)
	var ob := _ob()
	ok(ob != null and ob._name_edit != null, "the checkpoint window is up, with its name field")
	var old: LineEdit = ob._name_edit
	ok(old.get_meta("web_key", "") == "onb_name", "the name field is named for the page's text box (onb_name)")
	var old_id := old.get_instance_id()
	# the player taps the field (the page's box opens) ... and the screen size changes while they type
	get_window().size = Vector2i(900, 420)
	await wait(0.3)
	ok(ob._name_edit != null and ob._name_edit != old and not is_instance_valid(old), "the window was built again: a new name field, the old one gone")
	# they press OK in the page's box: the text arrives for the field they tapped
	WebInput.fill(old_id, "onb_name", "มะลิ")
	await wait(0.1)
	ok(ob._name_edit.text == "มะลิ", "the typed name is in the new field (%s)" % ob._name_edit.text)
	# and a rebuild after that keeps it
	get_window().size = Vector2i(1280, 720)
	await wait(0.3)
	ok(ob._name_edit.text == "มะลิ", "built again once more: the name is still there")
	# a field nobody rebuilt gets its text as before
	WebInput.fill(ob._name_edit.get_instance_id(), "onb_name", "มะลิ2")
	ok(ob._name_edit.text == "มะลิ2", "the field itself, when it is still there")
	# OK pressed in the very frame the window is built again: the old field still exists but is on its way out
	var going: LineEdit = ob._name_edit
	var going_id := going.get_instance_id()
	ob._build()
	ok(is_instance_valid(going) and WebInput.going(going) and not WebInput.going(ob._name_edit) and ob._name_edit != going, "same frame: the old field is still there, its window queued to go")
	WebInput.fill(going_id, "onb_name", "มะลิ3")
	ok(ob._name_edit.text == "มะลิ3", "the text goes to the new field, not the one going (%s)" % ob._name_edit.text)
	await wait(0.1)
	# a field without a name and gone: nothing happens, no error
	var tmp := LineEdit.new()
	add_child(tmp)
	var tmp_id := tmp.get_instance_id()
	tmp.free()
	WebInput.fill(tmp_id, "", "x")
	ok(true, "text for a field that is gone and has no name: dropped quietly")
	print("TYPEDNAME ", "PASS" if fails == 0 else "FAIL %d" % fails)
	get_tree().quit()
