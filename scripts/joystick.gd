class_name Joystick
extends Control
## Floating walk stick. Hidden until needed:
## - touch (or click) anywhere in the left half of the screen: the stick appears under the finger, drag to walk
## - press W/A/S/D or the arrow keys: the stick appears in the bottom-left corner and shows the direction
## This control covers the left half of the screen behind the other HUD controls, so buttons on top
## still get their taps first. A quick tap that does not drag is passed on to the world (`tapped`).

signal tapped(screen_pos: Vector2)

const RADIUS := 22.0          # how far the knob centre can move from the base centre
const DEAD := 0.2             # ignore tiny pushes
const TAP_MOVE := 6.0         # a press that moves less than this...
const TAP_MS := 350           # ...and lifts within this many ms is a tap, not a walk

var vector := Vector2.ZERO
var _held := false
var _start := Vector2.ZERO    # where the finger went down (local)
var _start_ms := 0
var _moved := false
var _keys := false            # shown because of the keyboard
var _base: TextureRect
var _knob: TextureRect

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP
	_base = TextureRect.new()
	_base.texture = Catalog.ui("ui_joystick_base_normal")
	_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_base)
	_knob = TextureRect.new()
	_knob.texture = Catalog.ui("ui_joystick_knob_normal")
	_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_knob)
	_show(false)

func _show(on: bool) -> void:
	_base.visible = on
	_knob.visible = on

## put the stick with its centre at c (local coordinates) and the knob pushed by off
func _place(c: Vector2, off: Vector2) -> void:
	_base.position = (c - _base.texture.get_size() / 2).round()
	_knob.position = (c + off - _knob.texture.get_size() / 2).round()

func _corner() -> Vector2:
	return Vector2(34, size.y - 34)

func held() -> bool:
	return _held

func shown() -> bool:
	return _base.visible

func release() -> void:
	_held = false
	vector = Vector2.ZERO
	_knob.modulate = Color.WHITE
	_show(false)

func _gui_input(e: InputEvent) -> void:
	# touches arrive here as emulated mouse events (project setting), so one code path serves both
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed:
			_held = true
			_keys = false
			_moved = false
			_start = e.position
			_start_ms = Time.get_ticks_msec()
			_knob.modulate = Color(0.8, 0.8, 0.8)
			_place(_start, Vector2.ZERO)
			_show(true)
		elif _held:
			var was_tap := not _moved and Time.get_ticks_msec() - _start_ms < TAP_MS
			release()
			if was_tap:
				tapped.emit(get_global_transform_with_canvas() * _start)
		accept_event()
	elif e is InputEventMouseMotion and _held:
		var off: Vector2 = (e.position - _start).limit_length(RADIUS)
		if (e.position - _start).length() > TAP_MOVE:
			_moved = true
		_place(_start, off)
		var v := off / RADIUS
		vector = v if v.length() > DEAD else Vector2.ZERO
		accept_event()

func _process(_d: float) -> void:
	if _held:
		return
	# keyboard: show the stick in the corner pointing where the keys walk (main reads the keys itself)
	var k := Vector2.ZERO
	var typing := get_viewport().gui_get_focus_owner() is LineEdit
	if not typing:
		k = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		if Input.is_physical_key_pressed(KEY_A): k.x -= 1
		if Input.is_physical_key_pressed(KEY_D): k.x += 1
		if Input.is_physical_key_pressed(KEY_W): k.y -= 1
		if Input.is_physical_key_pressed(KEY_S): k.y += 1
	if k != Vector2.ZERO:
		_keys = true
		_place(_corner(), k.limit_length(1.0) * RADIUS)
		_show(true)
	elif _keys:
		_keys = false
		_show(false)
