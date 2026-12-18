class_name WebInput
## Typing in the browser build goes through a real text box of the page (window.clInput in
## server/web_head.html) instead of Godot's own LineEdit: Thai keyboards, autocorrect and
## composing work as in any other site, and the box sits at the top of the screen, above the
## phone keyboard. On other platforms (desktop runs, tests) nothing changes.

static var _cb: JavaScriptObject     # keep the callback alive while the box is open

static func available() -> bool:
	return OS.has_feature("web") and JavaScriptBridge.get_interface("clInput") != null

## open the box; on_text(text) is called when the player sends. keep = stay open for the next line (chat)
static func ask(value: String, max_len: int, ok_text: String, hint: String, keep: bool, on_text: Callable) -> void:
	var js: JavaScriptObject = JavaScriptBridge.get_interface("clInput")
	_cb = JavaScriptBridge.create_callback(func(args: Array) -> void: on_text.call(str(args[0])))
	var o: JavaScriptObject = JavaScriptBridge.create_object("Object")
	o.value = value
	o.max = max_len
	o.ok = ok_text
	o.hint = hint
	o.keep = keep
	js.open(o, _cb)

static func close() -> void:
	if available():
		JavaScriptBridge.get_interface("clInput").close()

static func is_open() -> bool:
	return available() and bool(JavaScriptBridge.get_interface("clInput").isOpen())

## a LineEdit that, in the browser, is filled through the page's text box when tapped
static func attach(le: LineEdit) -> void:
	if not OS.has_feature("web"):
		return
	le.focus_mode = Control.FOCUS_NONE
	le.virtual_keyboard_enabled = false
	le.gui_input.connect(func(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and not e.pressed and available():
			le.accept_event()
			ask(le.text, le.max_length, "ตกลง", le.placeholder_text, false, func(t: String) -> void:
				le.text = t
				le.text_changed.emit(t)))

## what the player is doing right now (zone, open window), sent along with error reports from the page
static func state(text: String) -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.eval("window.clState = %s" % JSON.stringify(text), true)
