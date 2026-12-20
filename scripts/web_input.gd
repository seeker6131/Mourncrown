class_name WebInput
## Typing in the browser build goes through a real text box of the page (window.clInput in
## server/web_head.html) instead of Godot's own LineEdit: Thai keyboards, autocorrect and
## composing work as in any other site, and the box sits at the top of the screen, above the
## phone keyboard. On other platforms (desktop runs, tests) nothing changes.

static var _cb: JavaScriptObject     # keep the callback alive while the box is open

static func available() -> bool:
	return OS.has_feature("web") and JavaScriptBridge.get_interface("clInput") != null

## open the box; on_text(text) is called when the player sends. keep = stay open for the next line (chat).
## enter_closes (the town chat): on a PC the Enter key sends and hands the keys back to the game (see web_head.html)
static func ask(value: String, max_len: int, ok_text: String, hint: String, keep: bool, on_text: Callable, enter_closes := false) -> void:
	var js: JavaScriptObject = JavaScriptBridge.get_interface("clInput")
	_cb = JavaScriptBridge.create_callback(func(args: Array) -> void: on_text.call(str(args[0])))
	var o: JavaScriptObject = JavaScriptBridge.create_object("Object")
	o.value = value
	o.max = max_len
	o.ok = ok_text
	o.hint = hint
	o.keep = keep
	o.enterCloses = enter_closes
	_let_go_keys()
	js.open(o, _cb)

static func close() -> void:
	if available():
		JavaScriptBridge.get_interface("clInput").close()

static func is_open() -> bool:
	return available() and bool(JavaScriptBridge.get_interface("clInput").isOpen())

## put the typing back in the open box (a click on the game took it away), keeping what was typed
static func focus() -> void:
	if available():
		_let_go_keys()
		JavaScriptBridge.get_interface("clInput").focus()

## the box is open and has the keys (the player is typing in it). Open but left for the game (a click or tap on
## the game): the keys and the walk stick work the game again
static func has_focus() -> bool:
	return available() and bool(JavaScriptBridge.get_interface("clInput").hasFocus())

## a key still held when the box takes the typing sends its "up" to the box, never to the game: let go of the
## game's keys now, or the player would walk on by itself once the box is left
static func _let_go_keys() -> void:
	for k in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_UP, KEY_DOWN, KEY_LEFT, KEY_RIGHT, KEY_SPACE, KEY_E]:
		if Input.is_physical_key_pressed(k):
			var e := InputEventKey.new()
			e.physical_keycode = k
			e.keycode = k
			e.pressed = false
			Input.parse_input_event(e)

## a LineEdit that, in the browser, is filled through the page's text box when tapped. key names the field
## (e.g. "onb_name"): if its window is built again while the player types (a phone's keyboard or browser bar
## changes the screen size, the phone turns), the text goes to the new field of that name, not to the old one
static func attach(le: LineEdit, key := "") -> void:
	if key != "":
		le.set_meta("web_key", key)
	if not OS.has_feature("web"):
		return
	le.focus_mode = Control.FOCUS_NONE
	le.virtual_keyboard_enabled = false
	var id := le.get_instance_id()
	le.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and not e.pressed and available():
			le.accept_event()
			ask(le.text, le.max_length, "ตกลง", le.placeholder_text, false, func(t: String) -> void: fill(id, key, t)))

## the typed text into the field it was typed for, or (built again meanwhile) the field with the same key
static func fill(id: int, key: String, t: String) -> void:
	var le := instance_from_id(id) as LineEdit
	if key != "" and (le == null or going(le)):   # gone, or going this frame (its window is being built again)
		for n in (Engine.get_main_loop() as SceneTree).root.find_children("*", "LineEdit", true, false):
			if n.get_meta("web_key", "") == key and not going(n):
				le = n
				break
	if le:
		le.text = t
		le.text_changed.emit(t)

## the node, or a window it sits in, is to be freed at the end of this frame
static func going(n: Node) -> bool:
	while n:
		if n.is_queued_for_deletion():
			return true
		n = n.get_parent()
	return false

## what the player is doing right now (zone, open window), sent along with error reports from the page
static func state(text: String) -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.clState = %s" % JSON.stringify(text), true)
